#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod agent;
mod desktop;
mod link;
mod screen;
mod shell;

use ta_application::Translator;
use ta_bridge::{online_translator, translate_with};

#[tauri::command]
async fn translate(
    translator: tauri::State<'_, Translator>,
    text: String,
    target: String,
) -> Result<String, String> {
    translate_with(&translator, &text, &target).await
}

/// Text that arrived before the window was ready to listen.
#[tauri::command]
fn pending_text(pending: tauri::State<'_, shell::Pending>) -> Option<String> {
    pending.take()
}

fn main() {
    let arguments: Vec<String> = std::env::args().skip(1).collect();
    match arguments.first().map(String::as_str) {
        Some("--mcp") => return agent::serve(),
        Some(caller) if caller.starts_with("chrome-extension://") => return link::run_host(caller),
        _ => {}
    }
    tauri::Builder::default()
        // Must come first: a second launch only brings the open window forward.
        .plugin(tauri_plugin_single_instance::init(|app, arguments, _| {
            shell::receive(app, &arguments)
        }))
        .plugin(shell::shortcuts())
        .manage(online_translator())
        .manage(shell::Pending::new(&arguments))
        .invoke_handler(tauri::generate_handler![translate, pending_text])
        .setup(shell::setup)
        .on_window_event(shell::hide_instead_of_closing)
        .run(tauri::generate_context!())
        .expect("the window system failed to start");
}
