#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
//! Strata native side: only what the webview cannot do (files, window, portable data folder).

use std::path::{Path, PathBuf};
use std::sync::OnceLock;
use tauri::ipc::Response;
use tauri::{WebviewUrl, WebviewWindowBuilder};

const APP: &str = "Strata";
static DATA_DIR: OnceLock<PathBuf> = OnceLock::new();

fn err(path: &str, e: std::io::Error) -> String { format!("{}: {}", path, e) }

/// `path` with something added after its extension: "a.json" → "a.json.tmp".
fn with_suffix(path: &Path, suffix: &str) -> PathBuf {
    let mut s = path.as_os_str().to_owned();
    s.push(suffix);
    PathBuf::from(s)
}

/// Raw file bytes. Decoding happens in JS.
#[tauri::command]
async fn read_bytes(path: String) -> Result<Response, String> { std::fs::read(&path).map(Response::new).map_err(|e| err(&path, e)) }

/// Write a text file through a temp file, so a crash never leaves half a file.
#[tauri::command]
async fn write_text(path: String, text: String) -> Result<(), String> {
    let p = Path::new(&path);
    let tmp = with_suffix(p, ".tmp");
    std::fs::write(&tmp, text).and_then(|_| std::fs::rename(&tmp, p)).map_err(|e| {
        let _ = std::fs::remove_file(&tmp);
        err(&path, e)
    })
}

#[tauri::command]
fn file_exists(path: String) -> bool { Path::new(&path).exists() }

#[tauri::command]
fn remove_file(path: String) -> Result<(), String> { std::fs::remove_file(&path).map_err(|e| err(&path, e)) }

/// App data folder: "Strata_data" next to the exe when writable (portable), else %APPDATA%.
#[tauri::command]
fn data_dir() -> String { DATA_DIR.get().map(|p| p.to_string_lossy().into_owned()).unwrap_or_default() }

fn resolve_data_dir() -> PathBuf {
    let portable = || {
        let dir = std::env::current_exe().ok()?.parent()?.join(format!("{APP}_data"));
        std::fs::create_dir_all(&dir).ok()?;
        let probe = dir.join(".write_test");
        std::fs::write(&probe, b"ok").ok()?;
        let _ = std::fs::remove_file(probe);
        Some(dir)
    };
    portable().unwrap_or_else(|| {
        let d = std::env::var("APPDATA").map(PathBuf::from).unwrap_or_else(|_| std::env::temp_dir()).join(APP);
        let _ = std::fs::create_dir_all(&d);
        d
    })
}

fn main() {
    let dir = DATA_DIR.get_or_init(resolve_data_dir).clone();
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![read_bytes, write_text, file_exists, remove_file, data_dir])
        .setup(move |app| {
            WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title(APP)
                .inner_size(1440.0, 880.0)
                .min_inner_size(900.0, 560.0)
                .drag_and_drop(true)
                .data_directory(dir)
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Strata");
}
