#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use base64::{engine::general_purpose::STANDARD, Engine};
use std::{
    fs,
    io::{self, Write},
    path::{Path, PathBuf},
};
use tauri::{AppHandle, Manager};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons};

fn directory(app: &AppHandle) -> Result<PathBuf, String> {
    let path = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&path).map_err(|e| e.to_string())?;
    Ok(path)
}
fn atomic(path: &Path, bytes: &[u8], replace: bool) -> io::Result<()> {
    let mut tmp = tempfile::NamedTempFile::new_in(path.parent().unwrap())?;
    tmp.write_all(bytes)?;
    tmp.as_file().sync_all()?;
    if replace {
        tmp.persist(path)?;
    } else {
        tmp.persist_noclobber(path)?;
    }
    Ok(())
}
#[tauri::command]
async fn load_project(app: AppHandle) -> Result<Option<String>, String> {
    match fs::read_to_string(directory(&app)?.join("composition.json")) {
        Ok(data) => Ok(Some(data)),
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}
#[tauri::command]
async fn save_project(app: AppHandle, data: String) -> Result<(), String> {
    atomic(
        &directory(&app)?.join("composition.json"),
        data.as_bytes(),
        true,
    )
    .map_err(|e| e.to_string())
}
#[tauri::command]
async fn export_image(app: AppHandle, name: String, data: String) -> Result<bool, String> {
    let last = directory(&app)?.join("destination.txt");
    let ext = if name.ends_with(".jpg") { "jpg" } else { "png" };
    let mut dialog = app
        .dialog()
        .file()
        .set_title("Esporta copertina")
        .set_file_name(&name)
        .add_filter(ext.to_uppercase(), &[ext]);
    if let Ok(folder) = fs::read_to_string(&last) {
        if Path::new(&folder).is_dir() {
            dialog = dialog.set_directory(folder);
        }
    }
    let Some(file) = dialog.blocking_save_file() else {
        return Ok(false);
    };
    let mut path = file.into_path().map_err(|e| e.to_string())?;
    let changed = path
        .extension()
        .and_then(|e| e.to_str())
        .is_none_or(|e| !e.eq_ignore_ascii_case(ext));
    if changed {
        path.set_extension(ext);
    }
    let exists = path.exists();
    if exists
        && changed
        && !app
            .dialog()
            .message(format!("Sostituire il file {}?", path.display()))
            .buttons(MessageDialogButtons::OkCancelCustom(
                "Sostituisci".into(),
                "Annulla".into(),
            ))
            .blocking_show()
    {
        return Ok(false);
    }
    let bytes = STANDARD.decode(data).map_err(|e| e.to_string())?;
    atomic(&path, &bytes, exists).map_err(|e| e.to_string())?;
    if let Some(parent) = path.parent() {
        let _ = atomic(&last, parent.to_string_lossy().as_bytes(), true);
    }
    Ok(true)
}
fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            load_project,
            save_project,
            export_image
        ])
        .run(tauri::generate_context!())
        .expect("Avvio non riuscito");
}
