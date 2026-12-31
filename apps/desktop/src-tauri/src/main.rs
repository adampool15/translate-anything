#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod desktop;
mod shell;

use ta_application::Translator;
use translate_anything::service::{online_translator, translate_with};

#[tauri::command]
async fn translate(
    translator: tauri::State<'_, Translator>,
    text: String,
    target: String,
) -> Result<String, String> {
    translate_with(&translator, &text, &target).await
}

fn main() {
    tauri::Builder::default()
        // Must come first: a second launch only brings the open window forward.
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            shell::show(app)
        }))
        .plugin(shell::shortcut())
        .manage(online_translator())
        .invoke_handler(tauri::generate_handler![translate])
        .setup(shell::setup)
        .on_window_event(shell::hide_instead_of_closing)
        .run(tauri::generate_context!())
        .expect("the window system failed to start");
}
