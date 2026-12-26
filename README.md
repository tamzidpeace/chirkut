# Chirkut (চিরকুট)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release: Beta](https://img.shields.io/badge/Release-v0.1.0--beta.6-orange.svg)](https://github.com/tamzidpeace/chirkut/releases/tag/v0.1.0-beta.6)
[![Website](https://img.shields.io/badge/Website-tamzidpeace.github.io%2Fchirkut-c8541e.svg)](https://tamzidpeace.github.io/chirkut/)
[![Web App (PWA)](https://img.shields.io/badge/Web_App-PWA-2f6f4e.svg)](https://tamzidpeace.github.io/chirkut/app/)

Visit the project website at [tamzidpeace.github.io/chirkut](https://tamzidpeace.github.io/chirkut/) (available in [English](https://tamzidpeace.github.io/chirkut/), [বাংলা](https://tamzidpeace.github.io/chirkut/bn/), and [العربية](https://tamzidpeace.github.io/chirkut/ar/)), or open the installable [Web App (PWA)](https://tamzidpeace.github.io/chirkut/app/) directly in your browser.

Chirkut is a free, open-source sticky notes app for macOS, Linux, Windows, Android, and Web (PWA) built with Tauri v2, Rust, React, TypeScript, Tailwind CSS v4, and SQLite (with IndexedDB + Web Crypto in the browser).

Most free sticky note apps give you plain text boxes without encryption, rich formatting, or builds outside one OS. Full note-taking apps rarely let you pin borderless sticky notes above other windows, or they put encryption and cross-platform access behind paid plans. Chirkut brings floating always-on-top sticky windows, per-note AES-256-GCM encryption, rich text editing, customizable paper themes, 30-day Trash recovery, and native English, Bengali, and Arabic support (with RTL layout) together in one MIT-licensed app.

All notes stay local on your device—in SQLite on native builds or IndexedDB in the Web App (PWA)—with no account required and no telemetry. iOS native support and optional end-to-end encrypted cloud sync across devices are planned when needed (iOS users can already install the PWA from Safari).

## Screenshots

| Light workspace (English and বাংলা) | Dark mode and floating sticky note |
| :---: | :---: |
| ![Chirkut Light Workspace](docs/screenshots/kagoz-light.png) | ![Chirkut Dark Mode with Floating Sticky](docs/screenshots/kagoz-dark-sticky.png) |

## Features

### Floating sticky windows (desktop)

On macOS, Linux, and Windows, any note can pop out into a borderless floating window with an always-on-top toggle. Edits sync in real time across open windows so changes in a pinned sticky note show up in the main workspace immediately.

### Per-note encryption and unlock modes

Locked notes each get a random 32-byte Data Encryption Key (DEK) with AES-256-GCM content encryption and Argon2id (`m=65536`, `t=3`, `p=1`) key wrapping. Plaintext is zeroed from memory when a note is locked.

You can choose how protected notes unlock:

- OS device auth and keyring: macOS Touch ID (`LocalAuthentication` with Keychain storage) and Linux Polkit (`pkexec`) with Secret Service (GNOME Keyring or KWallet).
- App master password: one password across protected notes, available on macOS, Linux, Windows, and Android.
- Per-note password: an independent password with an optional hint for individual notes.

### Rich text editor, Markdown, and block controls

The TipTap editor supports Notion-style Markdown (live `#`–`####` headings, `**bold**`, `*italic*`, `==highlight==`, `[label](url)` links, `![alt](url)` images, `- [ ]` checklists, quotes, fenced code blocks with one-click Copy, tables with row reordering, smart GFM Markdown paste, Copy as Markdown, and a `/` slash block menu).

Every block—tables, code blocks, paragraphs, headings, quotes, dividers, images, and checklist/bullet/numbered items—can be dragged and reordered via the left-gutter `⋮⋮` handle (or duplicated/deleted from its click menu), with a `+` button to insert blocks below. Pressing `Enter` in the note title jumps directly into the editor body, and the desktop sidebar can be resized by dragging its edge.

You can switch between light and dark app themes, 6 paper color tints (`paper`, `butter`, `sage`, `mist`, `blush`, `clay`), 4 font families (`Sans`, `Serif`, `Mono`, `Hand`), and 4 text size presets.

### Trilingual interface (English, বাংলা, and العربية)

Switch between English, Bengali, and Arabic at any time. Bengali uses `Hind Siliguri` and `Noto Serif Bengali`, while Arabic uses `IBM Plex Sans Arabic` and `Noto Naskh Arabic` and flips the workspace to right-to-left (`dir="rtl"`) with Arabic-Indic numerals for relative timestamps.

### Local storage today, cloud sync planned

Notes live in a local SQLite database running in WAL mode (or IndexedDB in the Web App) with zero telemetry and no account sign-up. Optional cloud sync is planned so you can sync encrypted notes across desktop and mobile devices when you want to, while keeping local-only storage as the default.

### Installable Web App (PWA)

If you prefer not to install a native binary—or want Chirkut on iOS, Chromebooks, or locked-down work machines—open the offline-first PWA at [tamzidpeace.github.io/chirkut/app/](https://tamzidpeace.github.io/chirkut/app/):

- **Offline-first & installable:** Pre-caches the app shell with Workbox and requests persistent browser storage so notes work offline after the first visit.
- **Client-side encryption:** Uses the browser's native Web Crypto API (`PBKDF2-SHA256` at 600,000 iterations + per-note random 32-byte `AES-256-GCM` keys) for Master Password and Per-Note Password locks.
- **JSON Backup & Restore:** Export a portable `chirkut-web-backup-v1` JSON snapshot (keeping encrypted notes encrypted) or restore it from **Settings**.

### 30-day Trash, Settings, and in-app updates

- **Locked-note delete verification:** Deleting a locked note requires verifying your password or device biometrics first.
- **30-day Trash recovery:** Deleted notes move to Trash for 30 days before automatic purge, and can be restored or permanently deleted from Trash at any time.
- **Centralized Settings page:** Manage appearance, language, Master Password, web backup/restore, and desktop app updates in one place.
- **In-app desktop auto-updater:** Desktop builds check GitHub Releases for Ed25519-signed updates and let you download and install new versions directly from inside the app.

### Keyboard shortcuts (desktop)

| Action | macOS | Linux / Windows |
| --- | --- | --- |
| New Note | `⌘N` | `Ctrl+N` |
| Search Notes | `⌘K` | `Ctrl+K` |
| Toggle Sidebar | `⌘\` | `Ctrl+\` |
| Move Block / List Item Up or Down | `⌥↑` / `⌥↓` | `Alt+↑` / `Alt+↓` |

## Platform support and installation

| Platform | Packages | Sticky mode | Unlock modes |
| --- | --- | --- | --- |
| macOS (`aarch64`, `x86_64`) | `Chirkut_0.1.0-beta.6_aarch64.dmg`, `Chirkut_0.1.0-beta.6_x64.dmg` | Floating always-on-top windows | Touch ID + Keychain, Master Password, Per-Note Password |
| Linux (`amd64`) | `Chirkut_0.1.0-beta.6_amd64.deb`, `Chirkut_0.1.0-beta.6_amd64.AppImage` | Floating always-on-top windows | Polkit (`pkexec`) + Secret Service, Master Password, Per-Note Password |
| Windows (`x86_64`) | `Chirkut_0.1.0-beta.6_x64-setup.exe` | Floating always-on-top windows | Credential Manager + Master Password, Per-Note Password |
| Android (`arm64-v8a`) | `Chirkut_0.1.0-beta.6_android-arm64.apk` | Single-window responsive layout | Master Password, Per-Note Password |
| Web (`PWA`) | [tamzidpeace.github.io/chirkut/app/](https://tamzidpeace.github.io/chirkut/app/) | Single-window responsive PWA | Master Password, Per-Note Password (Web Crypto) |

### macOS (Apple Silicon and Intel)

1. Download the `.dmg` matching your Mac from [Releases (`v0.1.0-beta.6`)](https://github.com/tamzidpeace/chirkut/releases/tag/v0.1.0-beta.6):
   - Apple Silicon (`M1` to `M4`): `Chirkut_0.1.0-beta.6_aarch64.dmg`
   - Intel (`x86_64`): `Chirkut_0.1.0-beta.6_x64.dmg`
2. Open the `.dmg` and drag the app into your Applications folder.
3. First-launch Gatekeeper step (macOS 15+): this beta build is ad-hoc signed without an Apple Developer ID certificate, so macOS blocks the first launch with an unidentified developer warning. On macOS 15 and later, right-clicking to open no longer bypasses Gatekeeper. Use either option below after copying the app to Applications:
   - Run this command in Terminal:
     ```bash
     xattr -dr com.apple.quarantine /Applications/Chirkut.app
     ```
   - Or open System Settings, go to Privacy & Security, scroll down, and click Open Anyway next to the notice for `Chirkut.app`.

After the first launch, the app opens normally.

### Linux desktop

1. Download the package matching your distribution from [Releases (`v0.1.0-beta.6`)](https://github.com/tamzidpeace/chirkut/releases/tag/v0.1.0-beta.6):
   - Debian, Ubuntu, Pop!_OS, or Mint (`.deb`):
     ```bash
     sudo apt install ./Chirkut_0.1.0-beta.6_amd64.deb
     ```
   - Portable Linux (`.AppImage`):
     ```bash
     chmod +x Chirkut_0.1.0-beta.6_amd64.AppImage
     ./Chirkut_0.1.0-beta.6_amd64.AppImage
     ```
2. Linux uses Secret Service (GNOME Keyring or KWallet via `libsecret`) for keyring storage and Polkit (`pkexec`) for device-owner unlock, along with App Master Password and Per-Note Password support.

### Windows

Download `Chirkut_0.1.0-beta.6_x64-setup.exe` from the [latest release](https://github.com/tamzidpeace/chirkut/releases/latest) and run the installer. Because the installer is not code-signed yet, Windows SmartScreen may show a warning; click More info, then Run anyway. The Windows backend uses SQLite encryption, Windows Credential Manager (`keyring`), App Master Password, and Per-Note Password. Windows Hello unlock is planned next.

### Android

1. Download `Chirkut_0.1.0-beta.6_android-arm64.apk` from [Releases (`v0.1.0-beta.6`)](https://github.com/tamzidpeace/chirkut/releases/tag/v0.1.0-beta.6).
2. Transfer or open the file on your Android device and allow Install unknown apps if prompted.
3. Android runs in a single-window responsive layout with App Master Password and Per-Note Password encryption. Hardware Android Keystore biometric unlock is planned next.

### Web App (PWA)

1. Open [tamzidpeace.github.io/chirkut/app/](https://tamzidpeace.github.io/chirkut/app/) in any modern browser.
2. **Desktop (Chrome / Edge / Brave) or Android:** Click the install button in the browser address bar or inside Chirkut's **Settings** page to install it as a standalone offline app.
3. **iPhone / iPad (Safari):** Tap **Share** -> **Add to Home Screen**.
4. Notes are stored in your browser's IndexedDB with Web Crypto (`AES-256-GCM`) encryption for locked notes. Use **Settings -> Backup & Restore (JSON)** to export or import backups across browsers or before clearing browser site data.

### Checksum verification

Verify any downloaded asset against `SHA256SUMS.txt` from the release assets:

```bash
shasum -a 256 -c SHA256SUMS.txt
```

## Build from source

### Prerequisites

- Node.js 22+ and pnpm (`corepack enable`)
- Rust stable (`rustup`)
- macOS: Xcode Command Line Tools (`xcode-select --install`) for `LocalAuthentication.framework` and `cc`
- Linux: `pkg-config`, `libwebkit2gtk-4.1-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `patchelf`, `libdbus-1-dev`, `libsecret-1-dev`, `libxdo-dev`, `libssl-dev`
- Android: JDK 17 (`JAVA_HOME`), Android SDK and NDK (`ANDROID_HOME`, `NDK_HOME`), `rustup target add aarch64-linux-android`

### Run and package

```bash
# Install frontend dependencies
pnpm install

# Launch in Tauri desktop dev mode
pnpm tauri dev

# Build production desktop bundles
pnpm tauri build --bundles app,dmg          # macOS
pnpm tauri build --bundles deb,appimage     # Linux
pnpm tauri build --bundles nsis             # Windows

# Build offline Web App (PWA) bundle into dist-pwa/
pnpm run build:pwa

# Initialize and build Android APK
pnpm tauri android init
pnpm tauri android build --apk --target aarch64
```

### Verification

```bash
# Rust crypto and SQLite unit tests
cd src-tauri && cargo test

# TypeScript type-check and production Vite bundle
pnpm run typecheck && pnpm build
```

## Roadmap

- [x] `v0.1.0-beta.1`: macOS Intel (`x86_64`), Apple Silicon (`aarch64`), and Android (`arm64`) beta builds
- [x] `v0.1.0-beta.2`: Cross-platform release adding Linux Desktop (`amd64` `.deb` and `.AppImage`), updated macOS Intel and Apple Silicon `.dmg`, Windows `.exe`, and Android (`arm64`) `.apk`
- [x] `v0.1.0-beta.3`: Arabic (`ar`) language with RTL layout and trilingual SEO website on GitHub Pages (`site/`)
- [x] `v0.1.0-beta.4`: Rebrand to Chirkut (চিরকুট), toggleable desktop sidebar (`⌘\` / `Ctrl+\`), and updated trilingual website
- [x] `v0.1.0-beta.5`: Offline-first Web App (PWA) at `/chirkut/app/` (IndexedDB + Web Crypto + JSON backup/restore), locked-note delete verification, 30-day Trash, Settings page, in-app desktop auto-updater, and Kagoz -> Chirkut welcome note migration
- [x] `v0.1.0-beta.6`: Notion-style universal block reordering (drag-and-drop, `+` insert, `⋮⋮` menu, `⌥↑`/`⌥↓`, and table row sorting across tables, code blocks, lists, and all blocks), resizable desktop sidebar, title `Enter` focus transition, and full GFM Markdown editor support (slash commands, tables, highlights, images, smart paste, Copy Markdown, and code block Copy)
- [ ] Native hardware biometrics: Android Keystore biometric unlock and Windows Hello (WinRT)
- [ ] iOS and iPadOS app: Touch ID / Face ID unlock via Keychain, when needed
- [ ] Cloud sync: optional end-to-end encrypted sync across desktop and mobile when needed, keeping local SQLite storage as the default
- [ ] Android release signing: dedicated release keystore for Play Store distribution and clean upgrades

## License

MIT License. See [LICENSE](LICENSE). Built by [Arafat Kamal](https://github.com/tamzidpeace).
