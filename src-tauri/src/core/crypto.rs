use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use argon2::{Algorithm, Argon2, Params, Version};
use rand::{rngs::OsRng, RngCore};
use zeroize::Zeroizing;

use crate::error::AppError;

pub const KEY_LEN: usize = 32;
pub const NONCE_LEN: usize = 12;
pub const SALT_LEN: usize = 16;
pub const MASTER_SENTINEL: &[u8] = b"kagoz-master-verifier-v1";

pub fn generate_random_bytes<const N: usize>() -> [u8; N] {
    let mut buf = [0u8; N];
    OsRng.fill_bytes(&mut buf);
    buf
}

pub fn generate_dek() -> Zeroizing<[u8; KEY_LEN]> {
    Zeroizing::new(generate_random_bytes::<KEY_LEN>())
}

pub fn derive_kek(password: &str, salt: &[u8; SALT_LEN]) -> Result<Zeroizing<[u8; KEY_LEN]>, AppError> {
    let params = Params::new(65536, 3, 1, Some(KEY_LEN))
        .map_err(|e| AppError::Crypto(format!("Argon2 params error: {e}")))?;
    let argon2 = Argon2::new(Algorithm::Argon2id, Version::V0x13, params);

    let mut out = Zeroizing::new([0u8; KEY_LEN]);
    argon2
        .hash_password_into(password.as_bytes(), salt, out.as_mut())
        .map_err(|e| AppError::Crypto(format!("Argon2 derivation failed: {e}")))?;
    Ok(out)
}

pub fn encrypt_bytes(key: &[u8; KEY_LEN], plaintext: &[u8]) -> Result<(Vec<u8>, [u8; NONCE_LEN]), AppError> {
    let cipher = Aes256Gcm::new_from_slice(key)
        .map_err(|e| AppError::Crypto(format!("Invalid AES key: {e}")))?;
    let nonce_bytes = generate_random_bytes::<NONCE_LEN>();
    let nonce = Nonce::from_slice(&nonce_bytes);
    let ciphertext = cipher
        .encrypt(nonce, plaintext)
        .map_err(|e| AppError::Crypto(format!("Encryption failed: {e}")))?;
    Ok((ciphertext, nonce_bytes))
}

pub fn decrypt_bytes(
    key: &[u8; KEY_LEN],
    nonce_bytes: &[u8; NONCE_LEN],
    ciphertext: &[u8],
) -> Result<Vec<u8>, AppError> {
    let cipher = Aes256Gcm::new_from_slice(key)
        .map_err(|e| AppError::Crypto(format!("Invalid AES key: {e}")))?;
    let nonce = Nonce::from_slice(nonce_bytes);
    cipher
        .decrypt(nonce, ciphertext)
        .map_err(|_| AppError::Crypto("Decryption authentication failed".to_string()))
}

pub fn wrap_dek(
    kek: &[u8; KEY_LEN],
    dek: &[u8; KEY_LEN],
) -> Result<(Vec<u8>, [u8; NONCE_LEN]), AppError> {
    encrypt_bytes(kek, dek)
}

pub fn unwrap_dek(
    kek: &[u8; KEY_LEN],
    nonce_bytes: &[u8; NONCE_LEN],
    wrapped: &[u8],
) -> Result<Zeroizing<[u8; KEY_LEN]>, AppError> {
    let raw = decrypt_bytes(kek, nonce_bytes, wrapped).map_err(|_| AppError::WrongPassword)?;
    if raw.len() != KEY_LEN {
        return Err(AppError::Crypto("Unwrapped DEK has invalid length".to_string()));
    }
    let mut dek = Zeroizing::new([0u8; KEY_LEN]);
    dek.copy_from_slice(&raw);
    Ok(dek)
}

pub fn create_master_verifier(
    master_password: &str,
) -> Result<(Zeroizing<[u8; KEY_LEN]>, [u8; SALT_LEN], [u8; NONCE_LEN], Vec<u8>), AppError> {
    let salt = generate_random_bytes::<SALT_LEN>();
    let kek = derive_kek(master_password, &salt)?;
    let (ciphertext, nonce) = encrypt_bytes(&kek, MASTER_SENTINEL)?;
    Ok((kek, salt, nonce, ciphertext))
}

pub fn verify_master_password(
    master_password: &str,
    salt: &[u8; SALT_LEN],
    nonce: &[u8; NONCE_LEN],
    verifier_ciphertext: &[u8],
) -> Result<Zeroizing<[u8; KEY_LEN]>, AppError> {
    let kek = derive_kek(master_password, salt)?;
    let decrypted =
        decrypt_bytes(&kek, nonce, verifier_ciphertext).map_err(|_| AppError::WrongPassword)?;
    if decrypted.as_slice() != MASTER_SENTINEL {
        return Err(AppError::WrongPassword);
    }
    Ok(kek)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round_trip_encrypt_decrypt_bengali_text() {
        let key = generate_dek();
        let text = "<p>বাংলা এবং English নোট — Kagoz Vault</p>";
        let (cipher, nonce) = encrypt_bytes(&key, text.as_bytes()).expect("encrypt");
        assert_ne!(cipher, text.as_bytes());
        let plain = decrypt_bytes(&key, &nonce, &cipher).expect("decrypt");
        assert_eq!(String::from_utf8(plain).unwrap(), text);
    }

    #[test]
    fn wrong_key_fails_decryption() {
        let key1 = generate_dek();
        let key2 = generate_dek();
        let (cipher, nonce) = encrypt_bytes(&key1, b"secret body").expect("encrypt");
        assert!(decrypt_bytes(&key2, &nonce, &cipher).is_err());
    }

    #[test]
    fn argon2_wrap_and_unwrap_dek() {
        let salt = generate_random_bytes::<SALT_LEN>();
        let kek = derive_kek("kagoz-secret", &salt).expect("derive");
        let dek = generate_dek();
        let (wrapped, nonce) = wrap_dek(&kek, &dek).expect("wrap");

        let unwrapped = unwrap_dek(&kek, &nonce, &wrapped).expect("unwrap");
        assert_eq!(*unwrapped, *dek);

        let wrong_kek = derive_kek("wrong-secret", &salt).expect("derive wrong");
        assert!(matches!(
            unwrap_dek(&wrong_kek, &nonce, &wrapped),
            Err(AppError::WrongPassword)
        ));
    }

    #[test]
    fn master_verifier_round_trip_and_failure() {
        let (kek, salt, nonce, verifier) =
            create_master_verifier("my-master-pass").expect("create verifier");
        let verified = verify_master_password("my-master-pass", &salt, &nonce, &verifier)
            .expect("verify ok");
        assert_eq!(*verified, *kek);

        assert!(matches!(
            verify_master_password("bad-pass", &salt, &nonce, &verifier),
            Err(AppError::WrongPassword)
        ));
    }
}
