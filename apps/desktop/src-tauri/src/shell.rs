//! Window, tray and global shortcut.

use tauri::menu::{Menu, MenuItem};
use tauri::plugin::TauriPlugin;
use tauri::tray::TrayIconBuilder;
use tauri::{App, AppHandle, Emitter, Manager, Window, WindowEvent, Wry};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

use crate::desktop;

const SHORTCUT: &str = "Ctrl+Alt+T";

pub fn show(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

pub fn shortcut() -> TauriPlugin<Wry> {
    tauri_plugin_global_shortcut::Builder::new()
        .with_handler(|app, _, event| {
            // On release, so the shortcut's keys do not mix with the copy.
            if event.state() != ShortcutState::Released {
                return;
            }
            let app = app.clone();
            std::thread::spawn(move || {
                // The other program still has the focus, so copy before showing our window.
                let selection = desktop::selected_text();
                show(&app);
                let _ = app.emit("selection", selection);
            });
        })
        .build()
}

pub fn setup(app: &mut App) -> Result<(), Box<dyn std::error::Error>> {
    // Another program may own the shortcut; the window still works without it.
    if app.global_shortcut().register(SHORTCUT).is_err() {
        eprintln!("the shortcut {SHORTCUT} is taken by another program");
    }
    let open = MenuItem::with_id(app, "open", "Abrir", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Salir", true, None::<&str>)?;
    let mut tray = TrayIconBuilder::new()
        .tooltip(format!("Translate Anything ({SHORTCUT})"))
        .menu(&Menu::with_items(app, &[&open, &quit])?)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "open" => show(app),
            "quit" => app.exit(0),
            _ => {}
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(())
}

pub fn hide_instead_of_closing(window: &Window, event: &WindowEvent) {
    if let WindowEvent::CloseRequested { api, .. } = event {
        api.prevent_close();
        let _ = window.hide();
    }
}
