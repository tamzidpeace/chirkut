use tauri::{AppHandle, Emitter, State};

use crate::error::AppError;
use crate::models::{AppSettings, AppSettingsPatch};
use crate::AppState;

#[tauri::command]
pub fn get_settings(state: State<'_, AppState>) -> Result<AppSettings, AppError> {
    state.db.get_settings()
}

#[tauri::command]
pub fn update_settings(
    app: AppHandle,
    state: State<'_, AppState>,
    patch: AppSettingsPatch,
) -> Result<AppSettings, AppError> {
    let updated = state.db.update_settings(&patch)?;
    let _ = app.emit("kagoz:settings-updated", &updated);
    Ok(updated)
}
