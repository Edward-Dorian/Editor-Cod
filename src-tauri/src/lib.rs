#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Serialize;
use std::fs;
use std::path::Path;

#[derive(Serialize)]
struct FsEntry {
    name: String,
    is_dir: bool,
}

#[tauri::command]
fn read_file(name: &str) -> Result<String, String> {
    return match fs::read_to_string(name) {
        Ok(content) => Ok(content),
        Err(err) => Err(err.to_string()),
    };
}

#[tauri::command]
fn save_file(name: String, value: String) -> Result<(), String> {
    fs::write(name, value).map_err(|err| err.to_string())
}

#[tauri::command]
fn read_dir(path: &str) -> Result<Vec<FsEntry>, String> {
    let mut entries = Vec::new();
    for entry in fs::read_dir(path).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        let name = entry.file_name().to_string_lossy().to_string();
        let is_dir = path.is_dir();
        entries.push(FsEntry { name, is_dir });
    }
    Ok(entries)
}

#[tauri::command]
fn get_parent_dir(path: &str) -> Option<String> {
    Path::new(path)
        .parent()
        .map(|p| p.to_string_lossy().to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            read_file,
            save_file,
            read_dir,
            get_parent_dir
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
