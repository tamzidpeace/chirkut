use std::ffi::CString;
use std::os::raw::{c_char, c_int};

use zeroize::Zeroizing;

use crate::core::crypto::KEY_LEN;
use crate::error::AppError;
use crate::platform::{
    delete_dek_from_keyring, load_dek_from_keyring, store_dek_in_keyring, PlatformSecurity,
};

extern "C" {
    fn kagoz_authenticate_device_owner(reason_utf8: *const c_char) -> c_int;
}

pub struct MacOsSecurity;

impl PlatformSecurity for MacOsSecurity {
    fn supports_biometric(&self) -> bool {
        true
    }

    fn authenticate_biometric(&self, reason: &str) -> Result<bool, AppError> {
        let sanitized = reason.replace('\0', " ");
        let c_reason = CString::new(sanitized)
            .map_err(|e| AppError::Platform(format!("Invalid auth reason string: {e}")))?;
        let ok = unsafe { kagoz_authenticate_device_owner(c_reason.as_ptr()) } == 1;
        Ok(ok)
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
