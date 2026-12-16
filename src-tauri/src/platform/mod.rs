use zeroize::Zeroizing;

use crate::core::crypto::KEY_LEN;
use crate::error::AppError;

#[cfg(target_os = "macos")]
mod macos;

#[cfg(target_os = "linux")]
mod linux;

#[cfg(target_os = "windows")]
mod windows;

#[cfg(target_os = "android")]
mod android;

#[cfg(not(any(
    target_os = "macos",
    target_os = "linux",
    target_os = "windows",
    target_os = "android"
)))]
mod fallback;

#[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
#[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
use keyring::Entry;

#[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
const KEYRING_SERVICE: &str = "com.kagoz.notes";

pub trait PlatformSecurity: Send + Sync {
    fn supports_biometric(&self) -> bool;
    fn authenticate_biometric(&self, reason: &str) -> Result<bool, AppError>;
    fn store_note_dek(&self, note_id: &str, dek: &[u8; KEY_LEN]) -> Result<(), AppError>;
    fn load_note_dek(&self, note_id: &str) -> Result<Zeroizing<[u8; KEY_LEN]>, AppError>;
    fn delete_note_dek(&self, note_id: &str) -> Result<(), AppError>;
}

pub fn create_platform_security() -> Box<dyn PlatformSecurity> {
    #[cfg(target_os = "macos")]
    {
        Box::new(macos::MacOsSecurity)
    }
    #[cfg(target_os = "linux")]
    {
        Box::new(linux::LinuxSecurity)
    }
    #[cfg(target_os = "windows")]
    {
        Box::new(windows::WindowsSecurity)
    }
    #[cfg(target_os = "android")]
    {
        Box::new(android::AndroidSecurity)
    }
    #[cfg(not(any(
        target_os = "macos",
        target_os = "linux",
        target_os = "windows",
        target_os = "android"
    )))]
    {
        Box::new(fallback::FallbackSecurity)
    }
}

#[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
fn keyring_entry(note_id: &str) -> Result<Entry, AppError> {
    Entry::new(KEYRING_SERVICE, &format!("note-dek-{note_id}"))
        .map_err(|e| AppError::Platform(format!("Keyring entry error: {e}")))
}

#[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
pub(crate) fn store_dek_in_keyring(note_id: &str, dek: &[u8; KEY_LEN]) -> Result<(), AppError> {
    let encoded = Zeroizing::new(BASE64.encode(dek));
    keyring_entry(note_id)?
        .set_password(&encoded)
        .map_err(|e| AppError::Platform(format!("Failed storing DEK in Keyring: {e}")))
}

#[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
pub(crate) fn load_dek_from_keyring(note_id: &str) -> Result<Zeroizing<[u8; KEY_LEN]>, AppError> {
    let encoded = Zeroizing::new(
        keyring_entry(note_id)?
            .get_password()
            .map_err(|e| AppError::Platform(format!("Failed reading DEK from Keyring: {e}")))?,
    );
    let decoded = Zeroizing::new(
        BASE64
            .decode(encoded.as_bytes())
            .map_err(|e| AppError::Crypto(format!("Corrupt Keyring DEK encoding: {e}")))?,
    );
    if decoded.len() != KEY_LEN {
        return Err(AppError::Crypto("Keyring DEK length mismatch".to_string()));
    }
    let mut dek = Zeroizing::new([0u8; KEY_LEN]);
    dek.copy_from_slice(&decoded);
    Ok(dek)
}

#[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
pub(crate) fn delete_dek_from_keyring(note_id: &str) -> Result<(), AppError> {
    match keyring_entry(note_id)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(AppError::Platform(format!(
            "Failed deleting DEK from Keyring: {e}"
        ))),
    }
}
