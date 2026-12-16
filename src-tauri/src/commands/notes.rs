use std::sync::Arc;

use tauri::{AppHandle, Emitter, State};
#[cfg(desktop)]
use tauri::Manager;
use zeroize::Zeroizing;

use crate::core::crypto::{
    create_master_verifier, decrypt_bytes, encrypt_bytes, generate_dek, generate_random_bytes,
    derive_kek, unwrap_dek, verify_master_password, wrap_dek, KEY_LEN, NONCE_LEN, SALT_LEN,
};
use crate::core::db::RawNoteRow;
use crate::error::AppError;
use crate::models::{CreateNoteInput, NoteEventPayload, NotePatch, NoteRecord, SetNoteLockInput};
use crate::AppState;

const MASTER_VERIFIER_META_KEY: &str = "master_verifier_v1";

fn to_fixed<const N: usize>(slice: Option<&[u8]>, label: &str) -> Result<[u8; N], AppError> {
    let bytes = slice.ok_or_else(|| AppError::Crypto(format!("Missing {label}")))?;
    bytes
        .try_into()
        .map_err(|_| AppError::Crypto(format!("Invalid {label} length")))
}

fn load_master_verifier(state: &AppState) -> Result<Option<([u8; SALT_LEN], [u8; NONCE_LEN], Vec<u8>)>, AppError> {
    let Some(blob) = state.db.get_meta(MASTER_VERIFIER_META_KEY)? else {
        return Ok(None);
    };
    if blob.len() <= SALT_LEN + NONCE_LEN {
        return Err(AppError::Crypto("Corrupt master password verifier".to_string()));
    }
    let mut salt = [0u8; SALT_LEN];
    salt.copy_from_slice(&blob[..SALT_LEN]);
    let mut nonce = [0u8; NONCE_LEN];
    nonce.copy_from_slice(&blob[SALT_LEN..SALT_LEN + NONCE_LEN]);
    let ciphertext = blob[SALT_LEN + NONCE_LEN..].to_vec();
    Ok(Some((salt, nonce, ciphertext)))
}

fn save_master_verifier(
    state: &AppState,
    salt: &[u8; SALT_LEN],
    nonce: &[u8; NONCE_LEN],
    ciphertext: &[u8],
) -> Result<(), AppError> {
    let mut blob = Vec::with_capacity(SALT_LEN + NONCE_LEN + ciphertext.len());
    blob.extend_from_slice(salt);
    blob.extend_from_slice(nonce);
    blob.extend_from_slice(ciphertext);
    state.db.set_meta(MASTER_VERIFIER_META_KEY, &blob)
}

fn emit_note_event(app: &AppHandle, note_id: &str, action: &str) {
    let _ = app.emit(
        "kagoz:note-updated",
        NoteEventPayload {
            note_id: note_id.to_string(),
            action: action.to_string(),
        },
    );
}

fn get_active_dek(state: &AppState, raw: &RawNoteRow) -> Result<Option<Zeroizing<[u8; KEY_LEN]>>, AppError> {
    {
        let cache = state
            .unlocked_deks
            .lock()
            .map_err(|_| AppError::Crypto("DEK cache mutex poisoned".to_string()))?;
        if let Some(dek) = cache.get(&raw.id) {
            return Ok(Some(dek.clone()));
        }
    }

    if raw.lock_mode == "master_password" {
        let master_guard = state
            .master_kek
            .lock()
            .map_err(|_| AppError::Crypto("Master key mutex poisoned".to_string()))?;
        if let Some(ref kek) = *master_guard {
            let wrapped = raw
                .wrapped_dek
                .as_deref()
                .ok_or_else(|| AppError::Crypto("Missing wrapped DEK".to_string()))?;
            let dek_nonce = to_fixed::<NONCE_LEN>(raw.dek_nonce.as_deref(), "dek_nonce")?;
            let dek = unwrap_dek(kek, &dek_nonce, wrapped)?;
            drop(master_guard);

            let mut cache = state
                .unlocked_deks
                .lock()
                .map_err(|_| AppError::Crypto("DEK cache mutex poisoned".to_string()))?;
            cache.insert(raw.id.clone(), dek.clone());
            return Ok(Some(dek));
        }
    }

    Ok(None)
}

pub fn resolve_note_for_frontend(state: &AppState, raw: RawNoteRow) -> Result<NoteRecord, AppError> {
    if !raw.is_encrypted {
        return Ok(NoteRecord {
            id: raw.id,
            title: raw.title,
            content: raw.content_plain,
            color: raw.color,
            font_family: raw.font_family,
            font_size: raw.font_size,
            lock_mode: raw.lock_mode,
            password_hint: raw.password_hint,
            is_pinned: raw.is_pinned,
            is_locked: false,
            created_at: raw.created_at,
            updated_at: raw.updated_at,
        });
    }

    if let Some(dek) = get_active_dek(state, &raw)? {
        let cipher = raw
            .content_cipher
            .as_deref()
            .ok_or_else(|| AppError::Crypto("Missing encrypted note content".to_string()))?;
        let nonce = to_fixed::<NONCE_LEN>(raw.content_nonce.as_deref(), "content_nonce")?;
        let plain_bytes = decrypt_bytes(&dek, &nonce, cipher)?;
        let content = String::from_utf8(plain_bytes)
            .map_err(|e| AppError::Crypto(format!("Invalid UTF-8 in note: {e}")))?;

        return Ok(NoteRecord {
            id: raw.id,
            title: raw.title,
            content,
            color: raw.color,
            font_family: raw.font_family,
            font_size: raw.font_size,
            lock_mode: raw.lock_mode,
            password_hint: raw.password_hint,
            is_pinned: raw.is_pinned,
            is_locked: false,
            created_at: raw.created_at,
            updated_at: raw.updated_at,
        });
    }

    Ok(NoteRecord {
        id: raw.id,
        title: raw.title,
        content: String::new(),
        color: raw.color,
        font_family: raw.font_family,
        font_size: raw.font_size,
        lock_mode: raw.lock_mode,
        password_hint: raw.password_hint,
        is_pinned: raw.is_pinned,
        is_locked: true,
        created_at: raw.created_at,
        updated_at: raw.updated_at,
    })
}

#[tauri::command]
pub fn list_notes(state: State<'_, AppState>) -> Result<Vec<NoteRecord>, AppError> {
    let raw_notes = state.db.list_raw_notes()?;
    let mut out = Vec::with_capacity(raw_notes.len());
    for raw in raw_notes {
        out.push(resolve_note_for_frontend(&state, raw)?);
    }
    Ok(out)
}

#[tauri::command]
pub fn get_note(state: State<'_, AppState>, id: String) -> Result<NoteRecord, AppError> {
    let raw = state.db.get_raw_note(&id)?;
    resolve_note_for_frontend(&state, raw)
}

#[tauri::command]
pub fn create_note(
    app: AppHandle,
    state: State<'_, AppState>,
    input: Option<CreateNoteInput>,
) -> Result<NoteRecord, AppError> {
    let settings = state.db.get_settings()?;
    let cfg = input.unwrap_or_default();

    let raw = state.db.insert_plain_note(
        cfg.title.as_deref().unwrap_or(""),
        cfg.content.as_deref().unwrap_or("<p></p>"),
        cfg.color.as_deref().unwrap_or(&settings.default_color),
        cfg.font_family
            .as_deref()
            .unwrap_or(&settings.default_font_family),
        cfg.font_size
            .as_deref()
            .unwrap_or(&settings.default_font_size),
        cfg.is_pinned.unwrap_or(false),
    )?;

    let record = resolve_note_for_frontend(&state, raw)?;
    emit_note_event(&app, &record.id, "created");
    Ok(record)
}

#[tauri::command]
pub fn update_note(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
    patch: NotePatch,
) -> Result<NoteRecord, AppError> {
    let existing = state.db.get_raw_note(&id)?;

    let updated_raw = if existing.is_encrypted {
        let cipher_pair = if let Some(ref next_html) = patch.content {
            let dek = get_active_dek(&state, &existing)?
                .ok_or_else(|| AppError::NoteLocked(id.clone()))?;
            let (cipher, nonce) = encrypt_bytes(&dek, next_html.as_bytes())?;
            Some((cipher, nonce))
        } else {
            None
        };
        state
            .db
            .update_note_encrypted_and_meta(&id, &patch, cipher_pair)?
    } else {
        state.db.update_note_plain_and_meta(&id, &patch)?
    };

    let record = resolve_note_for_frontend(&state, updated_raw)?;
    emit_note_event(&app, &record.id, "updated");
    Ok(record)
}

#[tauri::command]
pub fn delete_note(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<(), AppError> {
    let raw = state.db.get_raw_note(&id)?;
    if raw.lock_mode == "device_biometric" {
        let _ = state.security.delete_note_dek(&id);
    }

    {
        let mut cache = state
            .unlocked_deks
            .lock()
            .map_err(|_| AppError::Crypto("DEK cache mutex poisoned".to_string()))?;
        cache.remove(&id);
    }

    state.db.delete_note(&id)?;

    #[cfg(desktop)]
    {
        let sticky_label = crate::commands::windows::sticky_window_label(&id);
        if let Some(win) = app.get_webview_window(&sticky_label) {
            let _ = win.close();
        }
    }

    emit_note_event(&app, &id, "deleted");
    Ok(())
}

#[tauri::command]
pub async fn unlock_note(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
    password: Option<String>,
) -> Result<NoteRecord, AppError> {
    let raw = state.db.get_raw_note(&id)?;
    if !raw.is_encrypted {
        return resolve_note_for_frontend(&state, raw);
    }

    match raw.lock_mode.as_str() {
        "note_password" => {
            let pw = password
                .filter(|p| !p.is_empty())
                .ok_or(AppError::WrongPassword)?;
            let salt = to_fixed::<SALT_LEN>(raw.kdf_salt.as_deref(), "kdf_salt")?;
            let dek_nonce = to_fixed::<NONCE_LEN>(raw.dek_nonce.as_deref(), "dek_nonce")?;
            let wrapped = raw
                .wrapped_dek
                .as_deref()
                .ok_or_else(|| AppError::Crypto("Missing wrapped DEK".to_string()))?;

            let kek = derive_kek(&pw, &salt)?;
            let dek = unwrap_dek(&kek, &dek_nonce, wrapped)?;

            let mut cache = state
                .unlocked_deks
                .lock()
                .map_err(|_| AppError::Crypto("DEK cache mutex poisoned".to_string()))?;
            cache.insert(id.clone(), dek);
        }
        "master_password" => {
            let pw = password
                .filter(|p| !p.is_empty())
                .ok_or(AppError::WrongPassword)?;
            let (salt, nonce, verifier) =
                load_master_verifier(&state)?.ok_or(AppError::MasterNotConfigured)?;
            let master_kek = verify_master_password(&pw, &salt, &nonce, &verifier)?;

            {
                let mut master_guard = state
                    .master_kek
                    .lock()
                    .map_err(|_| AppError::Crypto("Master key mutex poisoned".to_string()))?;
                *master_guard = Some(master_kek.clone());
            }

            let dek_nonce = to_fixed::<NONCE_LEN>(raw.dek_nonce.as_deref(), "dek_nonce")?;
            let wrapped = raw
                .wrapped_dek
                .as_deref()
                .ok_or_else(|| AppError::Crypto("Missing wrapped DEK".to_string()))?;
            let dek = unwrap_dek(&master_kek, &dek_nonce, wrapped)?;

            let mut cache = state
                .unlocked_deks
                .lock()
                .map_err(|_| AppError::Crypto("DEK cache mutex poisoned".to_string()))?;
            cache.insert(id.clone(), dek);
        }
        "device_biometric" => {
            let security = Arc::clone(&state.security);
            let reason = if raw.title.trim().is_empty() {
                "Unlock encrypted Chirkut note".to_string()
            } else {
                format!("Unlock \"{}\"", raw.title.trim())
            };

            let authed = tauri::async_runtime::spawn_blocking(move || {
                security.authenticate_biometric(&reason)
            })
            .await
            .map_err(|e| AppError::Platform(format!("Biometric task join error: {e}")))??;

            if !authed {
                return Err(AppError::BiometricFailed(
                    "Authentication cancelled or not verified".to_string(),
                ));
            }

            let dek = state.security.load_note_dek(&id)?;
            let mut cache = state
                .unlocked_deks
                .lock()
                .map_err(|_| AppError::Crypto("DEK cache mutex poisoned".to_string()))?;
            cache.insert(id.clone(), dek);
        }
        other => {
            return Err(AppError::InvalidInput(format!(
                "Unsupported lock mode: {other}"
            )));
        }
    }

    let resolved = resolve_note_for_frontend(&state, raw)?;
    emit_note_event(&app, &id, "unlocked");
    Ok(resolved)
}

#[tauri::command]
pub fn lock_note(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<(), AppError> {
    let raw = state.db.get_raw_note(&id)?;
    if raw.lock_mode == "master_password" {
        {
            let mut master_guard = state
                .master_kek
                .lock()
                .map_err(|_| AppError::Crypto("Master key mutex poisoned".to_string()))?;
            *master_guard = None;
        }

        let all_notes = state.db.list_raw_notes()?;
        let mut cache = state
            .unlocked_deks
            .lock()
            .map_err(|_| AppError::Crypto("DEK cache mutex poisoned".to_string()))?;
        for note in all_notes {
            if note.lock_mode == "master_password" {
                cache.remove(&note.id);
            }
        }
    } else {
        let mut cache = state
            .unlocked_deks
            .lock()
            .map_err(|_| AppError::Crypto("DEK cache mutex poisoned".to_string()))?;
        cache.remove(&id);
    }

    emit_note_event(&app, &id, "locked");
    Ok(())
}

#[tauri::command]
pub fn set_note_lock(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
    input: SetNoteLockInput,
) -> Result<NoteRecord, AppError> {
    let raw = state.db.get_raw_note(&id)?;
    let previous_mode = raw.lock_mode.clone();

    let plaintext = if raw.is_encrypted {
        let dek =
            get_active_dek(&state, &raw)?.ok_or_else(|| AppError::NoteLocked(id.clone()))?;
        let cipher = raw
            .content_cipher
            .as_deref()
            .ok_or_else(|| AppError::Crypto("Missing encrypted content".to_string()))?;
        let nonce = to_fixed::<NONCE_LEN>(raw.content_nonce.as_deref(), "content_nonce")?;
        let bytes = decrypt_bytes(&dek, &nonce, cipher)?;
        String::from_utf8(bytes)
            .map_err(|e| AppError::Crypto(format!("Invalid UTF-8 in note: {e}")))?
    } else {
        raw.content_plain.clone()
    };

    if previous_mode == "device_biometric" && input.lock_mode != "device_biometric" {
        let _ = state.security.delete_note_dek(&id);
    }

    let updated_raw = match input.lock_mode.as_str() {
        "none" => {
            {
                let mut cache = state
                    .unlocked_deks
                    .lock()
                    .map_err(|_| AppError::Crypto("DEK cache mutex poisoned".to_string()))?;
                cache.remove(&id);
            }
            state.db.set_note_unlocked_storage(&id, &plaintext)?
        }
        "note_password" => {
            let pw = input
                .password
                .as_deref()
                .map(str::trim)
                .filter(|p| !p.is_empty())
                .ok_or_else(|| {
                    AppError::InvalidInput("Password is required for per-note lock".to_string())
                })?;

            let dek = generate_dek();
            let salt = generate_random_bytes::<SALT_LEN>();
            let kek = derive_kek(pw, &salt)?;
            let (wrapped_dek, dek_nonce) = wrap_dek(&kek, &dek)?;
            let (content_cipher, content_nonce) = encrypt_bytes(&dek, plaintext.as_bytes())?;

            {
                let mut cache = state
                    .unlocked_deks
                    .lock()
                    .map_err(|_| AppError::Crypto("DEK cache mutex poisoned".to_string()))?;
                cache.insert(id.clone(), dek);
            }

            state.db.set_note_encrypted_storage(
                &id,
                "note_password",
                &content_cipher,
                &content_nonce,
                Some(&wrapped_dek),
                Some(&dek_nonce),
                Some(&salt),
                input.password_hint.as_deref(),
            )?
        }
        "master_password" => {
            let active_master_kek = {
                let guard = state
                    .master_kek
                    .lock()
                    .map_err(|_| AppError::Crypto("Master key mutex poisoned".to_string()))?;
                guard.clone()
            };

            let master_kek = if let Some(kek) = active_master_kek {
                kek
            } else if let Some((salt, nonce, verifier)) = load_master_verifier(&state)? {
                let pw = input
                    .password
                    .as_deref()
                    .filter(|p| !p.is_empty())
                    .ok_or(AppError::MasterLocked)?;
                let verified = verify_master_password(pw, &salt, &nonce, &verifier)?;
                let mut guard = state
                    .master_kek
                    .lock()
                    .map_err(|_| AppError::Crypto("Master key mutex poisoned".to_string()))?;
                *guard = Some(verified.clone());
                verified
            } else {
                let pw = input
                    .password
                    .as_deref()
                    .map(str::trim)
                    .filter(|p| !p.is_empty())
                    .ok_or(AppError::MasterNotConfigured)?;
                let (kek, salt, nonce, verifier) = create_master_verifier(pw)?;
                save_master_verifier(&state, &salt, &nonce, &verifier)?;
                let mut guard = state
                    .master_kek
                    .lock()
                    .map_err(|_| AppError::Crypto("Master key mutex poisoned".to_string()))?;
                *guard = Some(kek.clone());
                kek
            };

            let dek = generate_dek();
            let (wrapped_dek, dek_nonce) = wrap_dek(&master_kek, &dek)?;
            let (content_cipher, content_nonce) = encrypt_bytes(&dek, plaintext.as_bytes())?;

            {
                let mut cache = state
                    .unlocked_deks
                    .lock()
                    .map_err(|_| AppError::Crypto("DEK cache mutex poisoned".to_string()))?;
                cache.insert(id.clone(), dek);
            }

            state.db.set_note_encrypted_storage(
                &id,
                "master_password",
                &content_cipher,
                &content_nonce,
                Some(&wrapped_dek),
                Some(&dek_nonce),
                None,
                None,
            )?
        }
        "device_biometric" => {
            let dek = generate_dek();
            state.security.store_note_dek(&id, &dek)?;
            let (content_cipher, content_nonce) = encrypt_bytes(&dek, plaintext.as_bytes())?;

            {
                let mut cache = state
                    .unlocked_deks
                    .lock()
                    .map_err(|_| AppError::Crypto("DEK cache mutex poisoned".to_string()))?;
                cache.insert(id.clone(), dek);
            }

            state.db.set_note_encrypted_storage(
                &id,
                "device_biometric",
                &content_cipher,
                &content_nonce,
                None,
                None,
                None,
                None,
            )?
        }
        other => {
            return Err(AppError::InvalidInput(format!(
                "Invalid lock mode: {other}"
            )));
        }
    };

    let record = resolve_note_for_frontend(&state, updated_raw)?;
    emit_note_event(&app, &id, "updated");
    Ok(record)
}

#[tauri::command]
pub fn has_master_password(state: State<'_, AppState>) -> Result<bool, AppError> {
    Ok(load_master_verifier(&state)?.is_some())
}

#[tauri::command]
pub fn set_master_password(
    state: State<'_, AppState>,
    password: String,
) -> Result<(), AppError> {
    let trimmed = password.trim();
    if trimmed.is_empty() {
        return Err(AppError::InvalidInput(
            "Master password cannot be empty".to_string(),
        ));
    }

    if load_master_verifier(&state)?.is_some() {
        let unlocked = {
            let guard = state
                .master_kek
                .lock()
                .map_err(|_| AppError::Crypto("Master key mutex poisoned".to_string()))?;
            guard.is_some()
        };
        if !unlocked {
            return Err(AppError::MasterLocked);
        }
    }

    let (new_kek, salt, nonce, verifier) = create_master_verifier(trimmed)?;
    save_master_verifier(&state, &salt, &nonce, &verifier)?;

    // Re-wrap any existing master_password notes if any exist in DB
    let all_notes = state.db.list_raw_notes()?;
    for note in all_notes {
        if note.lock_mode == "master_password" {
            if let Some(dek) = get_active_dek(&state, &note)? {
                let (wrapped_dek, dek_nonce) = wrap_dek(&new_kek, &dek)?;
                let cipher = note
                    .content_cipher
                    .as_deref()
                    .ok_or_else(|| AppError::Crypto("Missing cipher".to_string()))?;
                let c_nonce = to_fixed::<NONCE_LEN>(note.content_nonce.as_deref(), "content_nonce")?;
                state.db.set_note_encrypted_storage(
                    &note.id,
                    "master_password",
                    cipher,
                    &c_nonce,
                    Some(&wrapped_dek),
                    Some(&dek_nonce),
                    None,
                    None,
                )?;
            }
        }
    }

    let mut guard = state
        .master_kek
        .lock()
        .map_err(|_| AppError::Crypto("Master key mutex poisoned".to_string()))?;
    *guard = Some(new_kek);
    Ok(())
}
