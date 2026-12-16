# Kagoz (কাগজ)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release: Beta](https://img.shields.io/badge/Release-v0.1.0--beta.2-orange.svg)](https://github.com/tamzidpeace/kagoz/releases/tag/v0.1.0-beta.2)

**Kagoz** is a free, open-source, privacy-first sticky notes app with native English & Bengali (`বাংলা`) support, built with **Tauri v2**, **Rust**, **React**, **TypeScript**, **Tailwind CSS v4**, and **SQLite**.

It gives you a calm paper-inspired workspace for organizing notes, popping any note out into an Always-on-Top floating sticky window on desktop that stays live-synced across windows, and encrypting sensitive notes locally using per-note keys.

---

## Screenshots

| Light Workspace (English + বাংলা) | Dark Mode + Floating Sticky Note |
| :---: | :---: |
| ![Kagoz Light Workspace](docs/screenshots/kagoz-light.png) | ![Kagoz Dark Mode with Floating Sticky](docs/screenshots/kagoz-dark-sticky.png) |

---

## Features

- **Native Multi-Window Sticky Notes (Desktop)**: Pop out any note into a borderless floating sticky window with **Always-on-Top** toggle and real-time sync across windows.
- **Per-Note Encryption**: Each locked note gets its own random 32-byte Data Encryption Key (DEK) and **AES-256-GCM** content encryption, with **Argon2id** (`m=65536`, `t=3`, `p=1`) key wrapping and plaintext zeroing when locked.
- **Flexible Unlock Modes**:
  - **Device Auth + OS Keyring**: macOS Touch ID (`LocalAuthentication` + Keychain), Linux Polkit (`pkexec`) + Secret Service (GNOME Keyring / KWallet)
  - **App Master Password**: One password across protected notes (available on all platforms including Windows & Android)
  - **Per-Note Password**: Independent password & optional hint per note
- **Rich Text Editor (TipTap)**: Live markdown shortcuts, headings (`H1`–`H3`), bold, italic, underline, strikethrough, bullet/numbered lists, interactive checklists, inline code, links, and undo/redo.
- **Paper Themes & Typography**: Light and Dark app themes, 6 paper color tints (`paper`, `butter`, `sage`, `mist`, `blush`, `clay`), 4 font families (`Sans`, `Serif`, `Mono`, `Hand`), and 4 size presets.
- **Bilingual UI (English & বাংলা)**: Instant switcher between English and Bengali interfaces with Bengali typography (`Hind Siliguri`, `Noto Serif Bengali`).
- **100% Local-First**: Stored locally in SQLite (WAL mode) with zero telemetry, zero accounts, and zero cloud lock-in.

### Keyboard Shortcuts (Desktop)

| Action | macOS | Linux / Windows |
| --- | --- | --- |
| New Note | `⌘N` | `Ctrl+N` |
| Search Notes | `⌘K` | `Ctrl+K` |

---

## Platform Support & Installation

### macOS (Apple Silicon `aarch64` & Intel `x86_64`)

1. Download the `.dmg` matching your Mac from [Releases (`v0.1.0-beta.2`)](https://github.com/tamzidpeace/kagoz/releases/tag/v0.1.0-beta.2):
   - **Apple Silicon (`M1`/`M2`/`M3`/`M4`):** `Kagoz_0.1.0-beta.2_aarch64.dmg`
   - **Intel (`x86_64`):** `Kagoz_0.1.0-beta.2_x64.dmg`
2. Open the `.dmg` and drag **Kagoz** into your **Applications** folder.
3. **First-launch Gatekeeper step (macOS 15+):**
   This beta build is ad-hoc signed (without a paid Apple Developer ID certificate), so macOS will block the first launch with an unidentified developer warning. On **macOS 15 and later**, right-click → Open no longer bypasses Gatekeeper. Use either option:
   - Run this in Terminal after copying the app into Applications:
     ```bash
     xattr -dr com.apple.quarantine /Applications/Kagoz.app
     ```
   - Or open **System Settings → Privacy & Security**, scroll down, and click **Open Anyway** next to the notice for `Kagoz.app`.

   After the first launch, Kagoz opens normally.

### Linux Desktop (`amd64` `.deb` & `.AppImage`)

1. Download the package matching your distro from [Releases (`v0.1.0-beta.2`)](https://github.com/tamzidpeace/kagoz/releases/tag/v0.1.0-beta.2):
   - **Debian / Ubuntu / Pop!_OS / Mint (`.deb`):**
     ```bash
     sudo apt install ./Kagoz_0.1.0-beta.2_amd64.deb
     ```
   - **Portable Linux (`.AppImage`):**
     ```bash
     chmod +x Kagoz_0.1.0-beta.2_amd64.AppImage
     ./Kagoz_0.1.0-beta.2_amd64.AppImage
     ```
2. Linux uses **Secret Service** (GNOME Keyring / KWallet via `libsecret`) for keyring storage and **Polkit (`pkexec`)** for device-owner unlock, plus full support for App Master Password and Per-Note Password.

### Android (`arm64-v8a`)

1. Download **`Kagoz_0.1.0-beta.2_android-arm64.apk`** from [Releases (`v0.1.0-beta.2`)](https://github.com/tamzidpeace/kagoz/releases/tag/v0.1.0-beta.2).
2. Transfer or download onto your Android device and allow **Install unknown apps** if prompted.
3. On Android, Kagoz runs in single-window responsive layout with **App Master Password** and **Per-Note Password** encryption (Android Keystore biometric unlock is planned next).

### Windows (`x86_64`)

- Download `Kagoz_0.1.0_x64-setup.exe` from the [latest release](https://github.com/tamzidpeace/kagoz/releases/latest) and run it. The installer is not code-signed, so SmartScreen may warn: click **More info → Run anyway**. Windows backend uses SQLite encryption + Windows Credential Manager (`keyring`), Master Password and Per-Note Password. Windows Hello unlock is planned next.

### Checksum Verification

*(Optional)* Verify any downloaded asset against `SHA256SUMS.txt` from the release assets:

```bash
shasum -a 256 -c SHA256SUMS.txt
```

---

## Build from Source

### Prerequisites

- **Node.js 22+** and **pnpm** (`corepack enable`)
- **Rust stable** (`rustup`)
- **macOS:** Xcode Command Line Tools (`xcode-select --install`) for `LocalAuthentication.framework` and `cc`
- **Linux:** `pkg-config`, `libwebkit2gtk-4.1-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `patchelf`, `libdbus-1-dev`, `libsecret-1-dev`, `libxdo-dev`, `libssl-dev`
- **Android:** JDK 17 (`JAVA_HOME`), Android SDK & NDK (`ANDROID_HOME`, `NDK_HOME`), `rustup target add aarch64-linux-android`

### Run & Package

```bash
# Install frontend dependencies
pnpm install

# Launch in Tauri desktop dev mode
pnpm tauri dev

# Build production desktop bundles
pnpm tauri build --bundles app,dmg          # macOS
pnpm tauri build --bundles deb,appimage     # Linux
pnpm tauri build --bundles nsis         # Windows

# Initialize & build Android APK
pnpm tauri android init
pnpm tauri android build --apk --target aarch64
```

### Verification

```bash
# Rust crypto & SQLite unit tests
cd src-tauri && cargo test

# TypeScript type-check & production Vite bundle
pnpm run typecheck && pnpm build
```

---

## Roadmap

- [x] **v0.1.0-beta.1** — macOS Intel (`x86_64`), Apple Silicon (`aarch64`), and Android (`arm64`) beta builds
- [x] **v0.1.0-beta.2** — Cross-platform release adding Linux Desktop (`amd64` `.deb` & `.AppImage`), updated macOS Intel + Apple Silicon `.dmg`, and Android (`arm64`) `.apk`
- [x] **Windows `.exe` installer** — Built via CI (`.github/workflows/release-windows.yml`)
- [ ] **Android Keystore + Windows Hello** — Native hardware biometric providers on Android and Windows

---

## License

MIT License — see [LICENSE](LICENSE). Built by [Arafat Kamal](https://github.com/tamzidpeace).
