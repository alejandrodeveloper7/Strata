#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
//! Strata native side: only what the webview cannot do (files, window, portable data folder).

use std::path::{Path, PathBuf};
use std::sync::OnceLock;
use tauri::ipc::{InvokeBody, Request, Response};
use tauri::{WebviewUrl, WebviewWindowBuilder};

const APP: &str = "Strata";
const REPO: &str = "https://github.com/alejandrodeveloper7/Strata";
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
async fn write_text(path: String, text: String) -> Result<(), String> { write_safely(&path, text.as_bytes()) }

/// The same for raw bytes: the body is the file, and the header "x-path" its path, percent encoded.
#[tauri::command]
fn write_bytes(request: Request<'_>) -> Result<(), String> {
    let path = request.headers().get("x-path").and_then(|v| v.to_str().ok()).ok_or("missing path")?;
    let InvokeBody::Raw(data) = request.body() else { return Err("expected raw body".into()) };
    write_safely(&percent_decode(path), data)
}

fn percent_decode(s: &str) -> String {
    let b = s.as_bytes();
    let hex = |i: usize| b.get(i).and_then(|c| (*c as char).to_digit(16)).map(|v| v as u8);
    let (mut out, mut i) = (Vec::with_capacity(b.len()), 0);
    while i < b.len() {
        match (b[i], hex(i + 1), hex(i + 2)) {
            (b'%', Some(h), Some(l)) => { out.push(h * 16 + l); i += 3; }
            (c, _, _) => { out.push(c); i += 1; }
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn write_safely(path: &str, data: &[u8]) -> Result<(), String> {
    let p = Path::new(path);
    let tmp = with_suffix(p, ".tmp");
    std::fs::write(&tmp, data).and_then(|_| std::fs::rename(&tmp, p)).map_err(|e| {
        let _ = std::fs::remove_file(&tmp);
        err(path, e)
    })
}

#[tauri::command]
fn file_exists(path: String) -> bool { Path::new(&path).exists() }

#[tauri::command]
fn remove_file(path: String) -> Result<(), String> { std::fs::remove_file(&path).map_err(|e| err(&path, e)) }

/// Open a page of the repository of this app in the browser. Nothing else can be opened.
#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    let page = url.strip_prefix(REPO).ok_or("address not allowed")?;
    if !page.starts_with('/') || !page.bytes().all(|c| c.is_ascii_alphanumeric() || b"/-_.".contains(&c)) || page.contains("..") { return Err("address not allowed".into()); }
    open_in_browser(&url)
}

#[cfg(windows)]
fn open_in_browser(url: &str) -> Result<(), String> {
    #[link(name = "shell32")]
    extern "system" {
        fn ShellExecuteW(hwnd: *mut std::ffi::c_void, verb: *const u16, file: *const u16, args: *const u16, dir: *const u16, show: i32) -> isize;
    }
    let wide = |s: &str| s.encode_utf16().chain([0]).collect::<Vec<u16>>();
    let (verb, file) = (wide("open"), wide(url));
    // SAFETY: both strings end in 0 and live until the call returns; the other pointers may be null.
    let r = unsafe { ShellExecuteW(std::ptr::null_mut(), verb.as_ptr(), file.as_ptr(), std::ptr::null(), std::ptr::null(), 1) };
    if r > 32 { Ok(()) } else { Err(format!("ShellExecute: {r}")) }
}
#[cfg(not(windows))]
fn open_in_browser(_: &str) -> Result<(), String> { Err("only on Windows".into()) }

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
        .invoke_handler(tauri::generate_handler![read_bytes, write_text, write_bytes, open_url, file_exists, remove_file, data_dir])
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
