use tauri::AppHandle;
#[cfg(desktop)]
use tauri::{Emitter, Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent};

use crate::error::AppError;

#[cfg(desktop)]
pub fn sticky_window_label(note_id: &str) -> String {
    let clean: String = note_id
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' {
                c
            } else {
                '-'
            }
        })
        .collect();
    format!("sticky-{clean}")
}

#[cfg(desktop)]
fn collect_open_stickies(app: &AppHandle, exclude_label: Option<&str>) -> Vec<String> {
    app.webview_windows()
        .keys()
        .filter(|label| exclude_label != Some(label.as_str()))
        .filter_map(|label| label.strip_prefix("sticky-").map(str::to_string))
        .collect()
}

#[cfg(desktop)]
fn emit_stickies_changed(app: &AppHandle, exclude_label: Option<&str>) {
    let ids = collect_open_stickies(app, exclude_label);
    let _ = app.emit("kagoz:stickies-changed", ids);
}

#[cfg(desktop)]
#[tauri::command]
pub fn open_sticky_window(app: AppHandle, note_id: String) -> Result<(), AppError> {
    let label = sticky_window_label(&note_id);
    if let Some(existing) = app.get_webview_window(&label) {
        let _ = existing.unminimize();
        let _ = existing.show();
        let _ = existing.set_focus();
        return Ok(());
    }

    let url = WebviewUrl::App(format!("index.html?sticky={note_id}").into());
    let win = WebviewWindowBuilder::new(&app, &label, url)
        .title("Chirkut Sticky")
        .inner_size(360.0, 420.0)
        .min_inner_size(280.0, 240.0)
        .decorations(false)
        .resizable(true)
        .shadow(true)
        .always_on_top(true)
        .build()
        .map_err(|e| AppError::Window(format!("Failed opening sticky window: {e}")))?;

    let app_handle = app.clone();
    let label_clone = label.clone();
    win.on_window_event(move |event| {
        if matches!(event, WindowEvent::Destroyed) {
            emit_stickies_changed(&app_handle, Some(&label_clone));
        }
    });

    emit_stickies_changed(&app, None);
    Ok(())
}

#[cfg(mobile)]
#[tauri::command]
pub fn open_sticky_window(_app: AppHandle, _note_id: String) -> Result<(), AppError> {
    Ok(())
}

#[cfg(desktop)]
#[tauri::command]
pub fn close_sticky_window(app: AppHandle, note_id: String) -> Result<(), AppError> {
    let label = sticky_window_label(&note_id);
    if let Some(win) = app.get_webview_window(&label) {
        win.close()
            .map_err(|e| AppError::Window(format!("Failed closing sticky window: {e}")))?;
        emit_stickies_changed(&app, Some(&label));
    }
    Ok(())
}

#[cfg(mobile)]
#[tauri::command]
pub fn close_sticky_window(_app: AppHandle, _note_id: String) -> Result<(), AppError> {
    Ok(())
}

#[cfg(desktop)]
#[tauri::command]
pub fn focus_main_window(app: AppHandle, note_id: Option<String>) -> Result<(), AppError> {
    if let Some(main_win) = app.get_webview_window("main") {
        let _ = main_win.unminimize();
        let _ = main_win.show();
        let _ = main_win.set_focus();
    }
    if let Some(id) = note_id {
        let _ = app.emit("kagoz:select-note", id);
    }
    Ok(())
}

#[cfg(mobile)]
#[tauri::command]
pub fn focus_main_window(_app: AppHandle, _note_id: Option<String>) -> Result<(), AppError> {
    Ok(())
}

#[cfg(desktop)]
#[tauri::command]
pub fn list_open_sticky_windows(app: AppHandle) -> Vec<String> {
    collect_open_stickies(&app, None)
}

#[cfg(mobile)]
#[tauri::command]
pub fn list_open_sticky_windows(_app: AppHandle) -> Vec<String> {
    Vec::new()
}
