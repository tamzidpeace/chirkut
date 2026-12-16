use zeroize::Zeroizing;

use crate::core::crypto::KEY_LEN;
use crate::error::AppError;
use crate::platform::PlatformSecurity;

pub struct AndroidSecurity;

impl PlatformSecurity for AndroidSecurity {
    fn supports_biometric(&self) -> bool {
        false
    }

    fn authenticate_biometric(&self, _reason: &str) -> Result<bool, AppError> {
        Err(AppError::BiometricFailed(
            "Android biometric unlock is coming soon; please use Master Password or Per-Note Password."
                .to_string(),
        ))
    }

    fn store_note_dek(&self, _note_id: &str, _dek: &[u8; KEY_LEN]) -> Result<(), AppError> {
        Err(AppError::Platform(
            "Android Keystore DEK storage is not yet enabled; use Master Password or Per-Note Password."
                .to_string(),
        ))
    }

    fn load_note_dek(&self, _note_id: &str) -> Result<Zeroizing<[u8; KEY_LEN]>, AppError> {
        Err(AppError::Platform(
            "Android Keystore DEK storage is not yet enabled; use Master Password or Per-Note Password."
                .to_string(),
        ))
    }

    fn delete_note_dek(&self, _note_id: &str) -> Result<(), AppError> {
        Ok(())
    }
}
