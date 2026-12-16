use serde::Serialize;
use tauri::{AppHandle, Emitter, State};

use crate::error::AppError;
use crate::models::{AppSettings, AppSettingsPatch};
use crate::AppState;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlatformInfo {
    pub os: String,
    pub is_mobile: bool,
    pub supports_multi_window: bool,
    pub supports_biometric: bool,
}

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

#[tauri::command]
pub fn get_platform_info(state: State<'_, AppState>) -> PlatformInfo {
    PlatformInfo {
        os: std::env::consts::OS.to_string(),
        is_mobile: cfg!(mobile),
        supports_multi_window: cfg!(desktop),
        supports_biometric: state.security.supports_biometric(),
    }
}
