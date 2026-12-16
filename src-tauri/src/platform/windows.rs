use zeroize::Zeroizing;

use crate::core::crypto::KEY_LEN;
use crate::error::AppError;
use crate::platform::{
    delete_dek_from_keyring, load_dek_from_keyring, store_dek_in_keyring, PlatformSecurity,
};

pub struct WindowsSecurity;

impl PlatformSecurity for WindowsSecurity {
    fn supports_biometric(&self) -> bool {
        false
    }

    fn authenticate_biometric(&self, _reason: &str) -> Result<bool, AppError> {
        Err(AppError::BiometricFailed(
            "Windows Hello unlock is coming soon; please use Master Password or Per-Note Password."
                .to_string(),
        ))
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
