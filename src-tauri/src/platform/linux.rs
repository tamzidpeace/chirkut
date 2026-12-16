use std::io::ErrorKind;
use std::process::Command;

use zeroize::Zeroizing;

use crate::core::crypto::KEY_LEN;
use crate::error::AppError;
use crate::platform::{
    delete_dek_from_keyring, load_dek_from_keyring, store_dek_in_keyring, PlatformSecurity,
};

pub struct LinuxSecurity;

impl LinuxSecurity {
    fn has_pkexec() -> bool {
        Command::new("which")
            .arg("pkexec")
            .output()
            .map(|out| out.status.success())
            .unwrap_or(false)
    }
}

impl PlatformSecurity for LinuxSecurity {
    fn supports_biometric(&self) -> bool {
        Self::has_pkexec()
    }

    fn authenticate_biometric(&self, _reason: &str) -> Result<bool, AppError> {
        match Command::new("pkexec").arg("true").status() {
            Ok(status) => Ok(status.success()),
            Err(err) if err.kind() == ErrorKind::NotFound => Err(AppError::BiometricFailed(
                "Polkit (pkexec) not available; use Master Password or Per-Note Password."
                    .to_string(),
            )),
            Err(err) => Err(AppError::BiometricFailed(format!(
                "Linux device authentication failed: {err}"
            ))),
        }
    }

    fn store_note_dek(&self, note_id: &str, dek: &[u8; KEY_LEN]) -> Result<(), AppError> {
        store_dek_in_keyring(note_id, dek)
    }

    fn load_note_dek(&self, note_id: &str) -> Result<Zeroizing<[u8; KEY_LEN]>, AppError> {
        load_dek_from_keyring(note_id)
    }

    fn delete_note_dek(&self, note_id: &str) -> Result<(), AppError> {
        delete_dek_from_keyring(note_id)
    }
}
