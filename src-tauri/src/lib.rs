pub mod commands;
pub mod core;
pub mod error;
pub mod models;
pub mod platform;

use std::collections::HashMap;
use std::sync::{Arc, Mutex};

use tauri::Manager;
use zeroize::Zeroizing;

use crate::core::crypto::KEY_LEN;
use crate::core::db::Database;
use crate::platform::{create_platform_security, PlatformSecurity};

pub struct AppState {
    pub db: Database,
    pub security: Arc<dyn PlatformSecurity>,
    pub unlocked_deks: Mutex<HashMap<String, Zeroizing<[u8; KEY_LEN]>>>,
    pub master_kek: Mutex<Option<Zeroizing<[u8; KEY_LEN]>>>,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let app_data_dir = app.path().app_data_dir()?;
            let db_path = app_data_dir.join("kagoz.db");
            let db = Database::open(&db_path)?;
            let security: Arc<dyn PlatformSecurity> = Arc::from(create_platform_security());

            app.manage(AppState {
                db,
                security,
                unlocked_deks: Mutex::new(HashMap::new()),
                master_kek: Mutex::new(None),
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::notes::list_notes,
            commands::notes::get_note,
            commands::notes::create_note,
            commands::notes::update_note,
            commands::notes::delete_note,
            commands::notes::unlock_note,
            commands::notes::lock_note,
            commands::notes::set_note_lock,
            commands::notes::has_master_password,
            commands::notes::set_master_password,
            commands::settings::get_settings,
            commands::settings::update_settings,
            commands::settings::get_platform_info,
            commands::windows::open_sticky_window,
            commands::windows::close_sticky_window,
            commands::windows::focus_main_window,
            commands::windows::list_open_sticky_windows,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Kagoz");
}
