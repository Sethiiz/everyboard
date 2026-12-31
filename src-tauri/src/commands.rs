use crate::vault::{self, BoardInfo, Vault};
use base64::{engine::general_purpose::STANDARD, Engine};
use std::{fs, path::PathBuf};
use tauri::{AppHandle, Manager};
use tauri_plugin_dialog::DialogExt;

type Res<T> = Result<T, String>;

fn config_file(app: &AppHandle) -> Res<PathBuf> {
    Ok(app.path().app_config_dir().map_err(|e| e.to_string())?.join("vault.txt"))
}

fn current(app: &AppHandle) -> Res<Vault> {
    let p = fs::read_to_string(config_file(app)?).map_err(|_| "Nenhum vault escolhido".to_string())?;
    let v = PathBuf::from(p.trim());
    if !v.is_dir() {
        return Err(format!("A pasta do vault não foi encontrada: {}", v.display()));
    }
    Ok(Vault(v))
}

#[tauri::command]
pub fn get_vault(app: AppHandle) -> Option<String> {
    current(&app).ok().map(|v| v.0.display().to_string())
}

#[tauri::command]
pub async fn pick_vault(app: AppHandle) -> Res<Option<String>> {
    let Some(p) = app.dialog().file().set_title("Escolha a pasta do vault").blocking_pick_folder() else {
        return Ok(None);
    };
    let p = p.into_path().map_err(|e| e.to_string())?;
    let cfg = config_file(&app)?;
    fs::create_dir_all(cfg.parent().unwrap()).map_err(|e| e.to_string())?;
    let s = p.display().to_string();
    vault::write_atomic(&cfg, s.as_bytes())?;
    Ok(Some(s))
}

#[tauri::command]
pub fn list_boards(app: AppHandle) -> Res<Vec<BoardInfo>> {
    current(&app)?.list()
}

#[tauri::command]
pub fn read_board(app: AppHandle, name: String) -> Res<(String, u64)> {
    current(&app)?.read(&name)
}

#[tauri::command]
pub async fn write_board(app: AppHandle, name: String, content: String, expected: Option<u64>) -> Res<u64> {
    current(&app)?.write(&name, &content, expected)
}

#[tauri::command]
pub fn rename_board(app: AppHandle, from: String, to: String) -> Res<()> {
    current(&app)?.rename(&from, &to)
}

#[tauri::command]
pub fn trash_board(app: AppHandle, name: String) -> Res<()> {
    current(&app)?.trash(&name)
}

#[tauri::command]
pub async fn write_asset(app: AppHandle, data: String, ext: String) -> Res<String> {
    let bytes = STANDARD.decode(data).map_err(|e| e.to_string())?;
    current(&app)?.write_asset(&bytes, &ext)
}

#[tauri::command]
pub async fn read_asset(app: AppHandle, name: String) -> Res<String> {
    Ok(STANDARD.encode(current(&app)?.read_asset(&name)?))
}

#[tauri::command]
pub async fn export_png(app: AppHandle, name: String, data: String) -> Res<bool> {
    let bytes = STANDARD.decode(data).map_err(|e| e.to_string())?;
    let Some(p) = app
        .dialog()
        .file()
        .set_file_name(format!("{name}.png"))
        .add_filter("PNG", &["png"])
        .blocking_save_file()
    else {
        return Ok(false);
    };
    fs::write(p.into_path().map_err(|e| e.to_string())?, bytes).map_err(|e| e.to_string())?;
    Ok(true)
}

#[tauri::command]
pub async fn clipboard_image() -> Option<String> {
    let img = arboard::Clipboard::new().ok()?.get_image().ok()?;
    let mut out = Vec::new();
    let mut enc = png::Encoder::new(&mut out, img.width as u32, img.height as u32);
    enc.set_color(png::ColorType::Rgba);
    enc.set_depth(png::BitDepth::Eight);
    enc.write_header().ok()?.write_image_data(&img.bytes).ok()?;
    Some(STANDARD.encode(out))
}
