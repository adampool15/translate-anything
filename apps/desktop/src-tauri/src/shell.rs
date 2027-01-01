//! Window, tray and global shortcuts.

use std::sync::{Mutex, PoisonError};
use std::time::Duration;

use tauri::menu::{Menu, MenuItem};
use tauri::plugin::TauriPlugin;
use tauri::tray::TrayIconBuilder;
use tauri::{App, AppHandle, Emitter, Manager, Window, WindowEvent, Wry};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, ShortcutState};

use crate::{desktop, screen};

const SELECTION: &str = "Ctrl+Alt+T";
const SCREEN: &str = "Ctrl+Alt+O";

pub struct Pending(Mutex<Option<String>>);

impl Pending {
    pub fn new(arguments: &[String]) -> Self {
        Self(Mutex::new(text_argument(arguments)))
    }

    pub fn take(&self) -> Option<String> {
        self.0.lock().unwrap_or_else(PoisonError::into_inner).take()
    }
}

fn text_argument(arguments: &[String]) -> Option<String> {
    let at = arguments.iter().position(|a| a == "--text")?;
    arguments.get(at + 1).cloned()
}

fn show(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

pub fn receive(app: &AppHandle, arguments: &[String]) {
    show(app);
    if let Some(text) = text_argument(arguments) {
        let _ = app.emit("selection", text);
    }
}

fn translate_screen(app: &AppHandle) {
    // Our own window must not be part of the picture.
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.hide();
    }
    std::thread::sleep(Duration::from_millis(250));
    let picture = screen::capture();
    show(app);
    let _ = app.emit("screen", picture);
}

pub fn shortcuts() -> TauriPlugin<Wry> {
    tauri_plugin_global_shortcut::Builder::new()
        .with_handler(|app, shortcut, event| {
            // On release, so the shortcut's keys do not mix with the copy.
            if event.state() != ShortcutState::Released {
                return;
            }
            let (app, whole_screen) = (app.clone(), shortcut.key == Code::KeyO);
            std::thread::spawn(move || {
                if whole_screen {
                    return translate_screen(&app);
                }
                // The other program still has the focus, so copy before showing our window.
                let selection = desktop::selected_text();
                show(&app);
                let _ = app.emit("selection", selection);
            });
        })
        .build()
}

pub fn setup(app: &mut App) -> Result<(), Box<dyn std::error::Error>> {
    // Another program may own a shortcut; the window still works without it.
    for shortcut in [SELECTION, SCREEN] {
        if app.global_shortcut().register(shortcut).is_err() {
            eprintln!("the shortcut {shortcut} is taken by another program");
        }
    }
    #[cfg(windows)]
    if let Err(error) = crate::link::register(&app.path().app_local_data_dir()?) {
        eprintln!("the browser link could not be registered: {error}");
    }
    let open = MenuItem::with_id(app, "open", "Abrir", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Salir", true, None::<&str>)?;
    let mut tray = TrayIconBuilder::new()
        .tooltip(format!("Translate Anything ({SELECTION})"))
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
