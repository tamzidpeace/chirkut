# Chirkut Web / PWA Version & Legacy Rebrand Migration — Design Spec

- **Date:** 2026-12-16
- **Branch:** `feat/pwa-web-version` (branched from `feat/trash-locked-delete-settings`)
- **Status:** Approved (Option A)

## 1. Goals
1. Deliver a **daily-driver Progressive Web App (PWA)** for Chirkut (`https://tamzidpeace.github.io/chirkut/app/`) so users on desktop or mobile who prefer not to install native binaries can install and use Chirkut offline directly from their browser.
2. Complete the **Kagoz -> Chirkut** cleanup across user-facing strings and add an idempotent SQLite migration that updates legacy `note-welcome` titles/bodies to Chirkut without touching user-edited notes or breaking backwards-compatible storage identifiers (`kagoz.db`, `com.kagoz.notes`, `MASTER_SENTINEL`, `kagoz:*` events/storage keys).

## 2. Architecture (Option A)

### 2.1 Storage: IndexedDB (`src/lib/webDb.ts` & `src/lib/webRepository.ts`)
- Replaces the prototype `MockNoteRepository` (previously `localStorage` with hardcoded demo passwords) with `WebIndexedDbRepository` implementing `NoteRepository`.
- **Database:** `chirkut-web-db` (version `1`) with two object stores:
  - `notes` (`keyPath: 'id'`): stores `StoredWebNote` records matching the native SQLite model (`isEncrypted`, `contentPlain`, `contentCiphertext`, `contentIv`, `wrappedDek`, `kdfSalt`, `wrapIv`, `deletedAt`, theme/font/pin metadata).
  - `meta` (`keyPath: 'key'`): stores `settings`, `master_verifier`, and `seeded_v1`.
- Calls `navigator.storage?.persist?.()` opportunistically on init to reduce browser eviction risk.
- Retains the 30-day Trash retention rule (`TRASH_RETENTION_DAYS = 30`), protected-note password verification on soft/permanent delete, and selective `emptyTrash()` behavior.
- Seeds one clean Chirkut welcome note (`id: 'note-welcome'`) only when `meta['seeded_v1']` is absent and `notes` is empty.

### 2.2 Encryption: Web Crypto API (`src/lib/webCrypto.ts`)
- Uses native `window.crypto.subtle`:
  - **Key Derivation:** `PBKDF2` with `SHA-256` and `600,000` iterations, `16`-byte random salt, deriving a `256`-bit AES-GCM KEK.
  - **Per-Note Encryption:** Random `32`-byte DEK per locked note encrypting note content with `AES-256-GCM` (`12`-byte IV), with the DEK wrapped by the derived KEK.
  - **In-Memory Unlock Cache:** Unlocked DEKs sit in an in-memory `Map<string, Uint8Array>` and are zeroed (`bytes.fill(0)`) on lock / lock-all / delete.
  - **Master Password Verifier:** Encrypts `chirkut-web-master-verifier-v1` sentinel using a dedicated PBKDF2 salt + IV; rotating master password re-wraps all `master_password`-protected notes cleanly.
  - Biometric unlock (`device_biometric`) is disabled on web (`supportsBiometric: false`), hidden in the lock modal, and rejected in `WebIndexedDbRepository`.

### 2.3 Backup & Restore (JSON)
- `WebIndexedDbRepository` supports `exportWebBackup()` and `importWebBackup(jsonText)`:
  - Schema: `chirkut-web-backup-v1`.
  - Encrypted notes remain encrypted in the exported JSON (`contentCiphertext` + `wrappedDek` + salts/IVs).
  - Import merges by `id` (skipping existing IDs) and sets `master_verifier` only if none exists locally.
- Exposed in the Web Settings page (replacing the prototype "Reset demo data" card on web).

### 2.4 PWA Packaging & Updates (`vite-plugin-pwa`, `src/lib/pwa.ts`, `src/components/PwaUpdateBanner.tsx`)
- `vite-plugin-pwa` builds the Service Worker (`registerType: 'prompt'`) and `manifest.webmanifest` **only** when Vite runs in `--mode pwa` (`disable: !isPwa`).
- Native Tauri builds (`pnpm run build`, `base: '/'`, `outDir: 'dist'`) remain completely free of Service Workers and web manifests.
- PWA builds (`pnpm run build:pwa`, `base: '/chirkut/app/'`, `outDir: 'dist-pwa'`) precache app shell assets (`js`, `css`, `html`, `ico`, `png`, `svg`, `woff2`) and cache Google Fonts via Workbox runtime rules.
- `src/lib/pwa.ts` captures `beforeinstallprompt`, detects standalone mode and iOS Safari, and wraps `virtual:pwa-register` behind `!isTauriRuntime()`.
- `PwaUpdateBanner` notifies web users when a new PWA bundle is ready to reload.

### 2.5 GitHub Pages CI & Landing Pages
- `.github/workflows/pages.yml` installs dependencies with `pnpm`, builds `dist-pwa` via `pnpm run build:pwa`, combines static `site/` with `dist-pwa/` at `_pages/app/`, and deploys `_pages/` to GitHub Pages.
- Landing pages (`site/index.html`, `site/bn/index.html`, `site/ar/index.html`) add an **"Open Web App (PWA)"** CTA button and a **Web (PWA)** row in the Platform Support comparison table.

## 3. Kagoz -> Chirkut Cleanup & DB Migration
- `src-tauri/src/core/db.rs`: Add one-time `app_meta` key `'rebrand_welcome_v1'` that updates `note-welcome` ONLY when `title = 'Welcome to Kagoz / কাগজে স্বাগতম'` AND `is_encrypted = 0`. Never modifies user-edited notes.
- `src-tauri/src/lib.rs`: Update `.expect("error while running Chirkut")`.
- Remove hardcoded prototype password hints (`demoHintValue`, `'kagoz'`, `'master'`, `mockPassword`, `masterPasswordMock`) from `LockCurtain.tsx`, `DeleteAuthModal.tsx`, `src/types/note.ts`, and `src/lib/repository.ts`.
