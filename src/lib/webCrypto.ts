/**
 * Browser Web Crypto encryption engine for Chirkut Web / PWA.
 *
 * Mirrors the native Rust envelope encryption model:
 * - Random 32-byte Data Encryption Key (DEK) per locked note
 * - AES-256-GCM note content encryption with 12-byte random IV
 * - PBKDF2-SHA256 (600,000 iterations, 16-byte random salt) -> 256-bit KEK
 * - KEK wraps each note's DEK (per-note password or master password)
 */

export const PBKDF2_ITERATIONS = 600_000;
export const SALT_LEN = 16;
export const IV_LEN = 12;
export const DEK_LEN = 32;
export const MASTER_VERIFIER_SENTINEL = 'chirkut-web-master-verifier-v1';

export interface MasterVerifier {
  kdfSalt: string;
  iv: string;
  ciphertext: string;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function requireSubtle(): SubtleCrypto {
  if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) {
    throw new Error(
      'Web Crypto API is unavailable. Open Chirkut over HTTPS or localhost.'
    );
  }
  return globalThis.crypto.subtle;
}

function toBufferBytes(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy;
}

export function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(length);
  globalThis.crypto.getRandomValues(out);
  return out;
}

export function generateDek(): Uint8Array<ArrayBuffer> {
  return randomBytes(DEK_LEN);
}

export function zeroBytes(bytes: Uint8Array): void {
  bytes.fill(0);
}

export function bytesToBase64(bytes: Uint8Array): string {
  const CHUNK_SIZE = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const chunk = bytes.subarray(i, Math.min(i + CHUNK_SIZE, bytes.length));
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

/** Derive a 256-bit AES-GCM Key Encryption Key from a password and salt. */
export async function deriveKek(
  password: string,
  salt: Uint8Array
): Promise<CryptoKey> {
  const subtle = requireSubtle();
  const baseKey = await subtle.importKey(
    'raw',
    textEncoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toBufferBytes(salt),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function wrapDekWithKek(
  dek: Uint8Array,
  kek: CryptoKey
): Promise<{ wrappedDek: string; wrapIv: string }> {
  const subtle = requireSubtle();
  const iv = randomBytes(IV_LEN);
  const cipherBuffer = await subtle.encrypt(
    { name: 'AES-GCM', iv },
    kek,
    toBufferBytes(dek)
  );
  return {
    wrappedDek: bytesToBase64(new Uint8Array(cipherBuffer)),
    wrapIv: bytesToBase64(iv),
  };
}

export async function wrapDek(
  dek: Uint8Array,
  password: string
): Promise<{ wrappedDek: string; kdfSalt: string; wrapIv: string }> {
  const salt = randomBytes(SALT_LEN);
  const kek = await deriveKek(password, salt);
  const { wrappedDek, wrapIv } = await wrapDekWithKek(dek, kek);
  return {
    wrappedDek,
    kdfSalt: bytesToBase64(salt),
    wrapIv,
  };
}

export async function unwrapDekWithKek(
  wrappedDek: string,
  wrapIv: string,
  kek: CryptoKey
): Promise<Uint8Array<ArrayBuffer>> {
  const subtle = requireSubtle();
  const cipher = base64ToBytes(wrappedDek);
  const iv = base64ToBytes(wrapIv);
  const plainBuffer = await subtle.decrypt(
    { name: 'AES-GCM', iv },
    kek,
    cipher
  );
  return new Uint8Array(plainBuffer);
}

export async function unwrapDek(
  wrapped: { wrappedDek: string; kdfSalt: string; wrapIv: string },
  password: string
): Promise<Uint8Array<ArrayBuffer>> {
  const salt = base64ToBytes(wrapped.kdfSalt);
  const kek = await deriveKek(password, salt);
  return unwrapDekWithKek(wrapped.wrappedDek, wrapped.wrapIv, kek);
}

async function importContentKey(dek: Uint8Array): Promise<CryptoKey> {
  const subtle = requireSubtle();
  return subtle.importKey(
    'raw',
    toBufferBytes(dek),
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptContent(
  plaintext: string,
  dek: Uint8Array
): Promise<{ ciphertext: string; iv: string }> {
  const subtle = requireSubtle();
  const key = await importContentKey(dek);
  const iv = randomBytes(IV_LEN);
  const encoded = textEncoder.encode(plaintext);
  const cipherBuffer = await subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );
  return {
    ciphertext: bytesToBase64(new Uint8Array(cipherBuffer)),
    iv: bytesToBase64(iv),
  };
}

export async function decryptContent(
  ciphertext: string,
  iv: string,
  dek: Uint8Array
): Promise<string> {
  const subtle = requireSubtle();
  const key = await importContentKey(dek);
  const cipherBytes = base64ToBytes(ciphertext);
  const ivBytes = base64ToBytes(iv);
  const plainBuffer = await subtle.decrypt(
    { name: 'AES-GCM', iv: ivBytes },
    key,
    cipherBytes
  );
  return textDecoder.decode(plainBuffer);
}

export async function createMasterVerifier(
  password: string
): Promise<{ verifier: MasterVerifier; kek: CryptoKey }> {
  const subtle = requireSubtle();
  const salt = randomBytes(SALT_LEN);
  const iv = randomBytes(IV_LEN);
  const kek = await deriveKek(password, salt);
  const cipherBuffer = await subtle.encrypt(
    { name: 'AES-GCM', iv },
    kek,
    textEncoder.encode(MASTER_VERIFIER_SENTINEL)
  );
  return {
    verifier: {
      kdfSalt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(cipherBuffer)),
    },
    kek,
  };
}

export async function verifyMasterPasswordAndDeriveKek(
  password: string,
  verifier: MasterVerifier
): Promise<CryptoKey | null> {
  const subtle = requireSubtle();
  try {
    const salt = base64ToBytes(verifier.kdfSalt);
    const iv = base64ToBytes(verifier.iv);
    const cipherBytes = base64ToBytes(verifier.ciphertext);
    const kek = await deriveKek(password, salt);
    const plainBuffer = await subtle.decrypt(
      { name: 'AES-GCM', iv },
      kek,
      cipherBytes
    );
    const decoded = textDecoder.decode(plainBuffer);
    return decoded === MASTER_VERIFIER_SENTINEL ? kek : null;
  } catch {
    return null;
  }
}

export async function verifyMasterPasswordHash(
  password: string,
  verifier: MasterVerifier
): Promise<boolean> {
  const kek = await verifyMasterPasswordAndDeriveKek(password, verifier);
  return kek !== null;
}
