use serde::Serialize;
use std::sync::Mutex;
use tauri::{AppHandle, State};
use tauri_plugin_updater::{Update, UpdaterExt};

type Res<T> = Result<T, String>;

#[derive(Default)]
pub struct Pending {
    update: Mutex<Option<Update>>,
    bytes: Mutex<Option<Vec<u8>>>,
}

#[derive(Serialize)]
pub struct UpdateInfo {
    version: String,
}

fn text(e: impl ToString) -> String {
    e.to_string()
}

#[tauri::command]
pub async fn check_update(app: AppHandle, pending: State<'_, Pending>) -> Res<Option<UpdateInfo>> {
    if cfg!(debug_assertions) {
        return Ok(None);
    }
    let found = app.updater().map_err(text)?.check().await.map_err(text)?;
    let info = found.as_ref().map(|u| UpdateInfo { version: u.version.clone() });
    *pending.update.lock().map_err(text)? = found;
    Ok(info)
}

#[tauri::command]
pub async fn download_update(pending: State<'_, Pending>) -> Res<()> {
    let update = pending.update.lock().map_err(text)?.clone().ok_or("Nenhuma atualização encontrada")?;
    let bytes = update.download(|_, _| {}, || {}).await.map_err(text)?;
    *pending.bytes.lock().map_err(text)? = Some(bytes);
    Ok(())
}

#[tauri::command]
pub async fn install_update(app: AppHandle, pending: State<'_, Pending>) -> Res<()> {
    let update = pending.update.lock().map_err(text)?.clone().ok_or("Nenhuma atualização encontrada")?;
    let bytes = pending.bytes.lock().map_err(text)?.take().ok_or("A atualização ainda não foi baixada")?;
    update.install(bytes).map_err(text)?;
    app.restart()
}
