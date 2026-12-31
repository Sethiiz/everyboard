#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod update;
mod vault;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(update::Pending::default())
        .invoke_handler(tauri::generate_handler![
            commands::get_vault,
            commands::pick_vault,
            commands::list_boards,
            commands::read_board,
            commands::write_board,
            commands::rename_board,
            commands::trash_board,
            commands::write_asset,
            commands::read_asset,
            commands::export_png,
            commands::clipboard_image,
            update::check_update,
            update::download_update,
            update::install_update,
        ])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar o Everyboard");
}
