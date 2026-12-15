use serde::Serialize;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum AppError {
    #[error("Database error: {0}")]
    Db(String),

    #[error("Cryptography error: {0}")]
    Crypto(String),

    #[error("Platform security error: {0}")]
    Platform(String),

    #[error("Not found: {0}")]
    NotFound(String),

    #[error("Invalid input: {0}")]
    InvalidInput(String),

    #[error("Note is locked: {0}")]
    NoteLocked(String),

    #[error("Master password is not configured")]
    MasterNotConfigured,

    #[error("Master password is locked")]
    MasterLocked,

    #[error("Incorrect password")]
    WrongPassword,

    #[error("Biometric authentication failed: {0}")]
    BiometricFailed(String),

    #[error("Window error: {0}")]
    Window(String),
}

impl AppError {
    pub fn code(&self) -> &'static str {
        match self {
            AppError::Db(_) => "DB_ERROR",
            AppError::Crypto(_) => "CRYPTO_ERROR",
            AppError::Platform(_) => "PLATFORM_ERROR",
            AppError::NotFound(_) => "NOT_FOUND",
            AppError::InvalidInput(_) => "INVALID_INPUT",
            AppError::NoteLocked(_) => "NOTE_LOCKED",
            AppError::MasterNotConfigured => "MASTER_NOT_CONFIGURED",
            AppError::MasterLocked => "MASTER_LOCKED",
            AppError::WrongPassword => "WRONG_PASSWORD",
            AppError::BiometricFailed(_) => "BIOMETRIC_FAILED",
            AppError::Window(_) => "WINDOW_ERROR",
        }
    }
}

impl Serialize for AppError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        #[derive(Serialize)]
        struct ErrPayload {
            code: &'static str,
            message: String,
        }

        let payload = ErrPayload {
            code: self.code(),
            message: self.to_string(),
        };
        payload.serialize(serializer)
    }
}

impl From<rusqlite::Error> for AppError {
    fn from(err: rusqlite::Error) -> Self {
        AppError::Db(err.to_string())
    }
}
