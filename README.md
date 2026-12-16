# Chirkut (চিরকুট)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release: Beta](https://img.shields.io/badge/Release-v0.1.0--beta.3-orange.svg)](https://github.com/tamzidpeace/chirkut/releases/tag/v0.1.0-beta.3)
[![Website](https://img.shields.io/badge/Website-tamzidpeace.github.io%2Fchirkut-c8541e.svg)](https://tamzidpeace.github.io/chirkut/)

Visit the project website at [tamzidpeace.github.io/chirkut](https://tamzidpeace.github.io/chirkut/) (available in [English](https://tamzidpeace.github.io/chirkut/), [বাংলা](https://tamzidpeace.github.io/chirkut/bn/), and [العربية](https://tamzidpeace.github.io/chirkut/ar/)).

Chirkut is a free, open-source sticky notes app for macOS, Linux, Windows, and Android built with Tauri v2, Rust, React, TypeScript, Tailwind CSS v4, and SQLite.

Most free sticky note apps give you plain text boxes without encryption, rich formatting, or builds outside one OS. Full note-taking apps rarely let you pin borderless sticky notes above other windows, or they put encryption and cross-platform access behind paid plans. Chirkut brings floating always-on-top sticky windows, per-note AES-256-GCM encryption, rich text editing, customizable paper themes, and native English, Bengali, and Arabic support (with RTL layout) together in one MIT-licensed app.

All notes stay in a local SQLite database today with no account required and no telemetry. iOS support and optional end-to-end encrypted cloud sync across devices are planned when needed.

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

### Rich text editor and paper themes

The TipTap editor supports live markdown shortcuts, `H1` to `H3` headings, bold, italic, underline, strikethrough, bullet and numbered lists, interactive checklists, inline code, links, and undo/redo.

You can switch between light and dark app themes, 6 paper color tints (`paper`, `butter`, `sage`, `mist`, `blush`, `clay`), 4 font families (`Sans`, `Serif`, `Mono`, `Hand`), and 4 text size presets.

### Trilingual interface (English, বাংলা, and العربية)

Switch between English, Bengali, and Arabic at any time. Bengali uses `Hind Siliguri` and `Noto Serif Bengali`, while Arabic uses `IBM Plex Sans Arabic` and `Noto Naskh Arabic` and flips the workspace to right-to-left (`dir="rtl"`) with Arabic-Indic numerals for relative timestamps.

### Local storage today, cloud sync planned

Notes live in a local SQLite database running in WAL mode with zero telemetry and no account sign-up. Optional cloud sync is planned so you can sync encrypted notes across desktop and mobile devices when you want to, while keeping local-only storage as the default.

### Keyboard shortcuts (desktop)

| Action | macOS | Linux / Windows |
| --- | --- | --- |
| New Note | `⌘N` | `Ctrl+N` |
| Search Notes | `⌘K` | `Ctrl+K` |
| Toggle Sidebar | `⌘\` | `Ctrl+\` |

## Platform support and installation

Note: the current `v0.1.0-beta.3` installers were built before the rename and still use the `Kagoz_` filename prefix (and `Kagoz.app` on macOS). Upcoming releases will switch installer filenames to `Chirkut_`.

| Platform | Packages | Sticky mode | Unlock modes |
| --- | --- | --- | --- |
| macOS (`aarch64`, `x86_64`) | `Kagoz_0.1.0-beta.3_aarch64.dmg`, `Kagoz_0.1.0-beta.3_x64.dmg` | Floating always-on-top windows | Touch ID + Keychain, Master Password, Per-Note Password |
| Linux (`amd64`) | `Kagoz_0.1.0-beta.3_amd64.deb`, `Kagoz_0.1.0-beta.3_amd64.AppImage` | Floating always-on-top windows | Polkit (`pkexec`) + Secret Service, Master Password, Per-Note Password |
| Windows (`x86_64`) | `Kagoz_0.1.0-beta.3_x64-setup.exe` | Floating always-on-top windows | Credential Manager + Master Password, Per-Note Password |
| Android (`arm64-v8a`) | `Kagoz_0.1.0-beta.3_android-arm64.apk` | Single-window responsive layout | Master Password, Per-Note Password |

### macOS (Apple Silicon and Intel)

1. Download the `.dmg` matching your Mac from [Releases (`v0.1.0-beta.3`)](https://github.com/tamzidpeace/chirkut/releases/tag/v0.1.0-beta.3):
   - Apple Silicon (`M1` to `M4`): `Kagoz_0.1.0-beta.3_aarch64.dmg`
   - Intel (`x86_64`): `Kagoz_0.1.0-beta.3_x64.dmg`
2. Open the `.dmg` and drag the app into your Applications folder.
3. First-launch Gatekeeper step (macOS 15+): this beta build is ad-hoc signed without an Apple Developer ID certificate, so macOS blocks the first launch with an unidentified developer warning. On macOS 15 and later, right-clicking to open no longer bypasses Gatekeeper. Use either option below after copying the app to Applications:
   - Run this command in Terminal:
     ```bash
     xattr -dr com.apple.quarantine /Applications/Kagoz.app
     ```
   - Or open System Settings, go to Privacy & Security, scroll down, and click Open Anyway next to the notice for `Kagoz.app`.

After the first launch, the app opens normally.

### Linux desktop

1. Download the package matching your distribution from [Releases (`v0.1.0-beta.3`)](https://github.com/tamzidpeace/chirkut/releases/tag/v0.1.0-beta.3):
   - Debian, Ubuntu, Pop!_OS, or Mint (`.deb`):
     ```bash
     sudo apt install ./Kagoz_0.1.0-beta.3_amd64.deb
     ```
   - Portable Linux (`.AppImage`):
     ```bash
     chmod +x Kagoz_0.1.0-beta.3_amd64.AppImage
     ./Kagoz_0.1.0-beta.3_amd64.AppImage
     ```
2. Linux uses Secret Service (GNOME Keyring or KWallet via `libsecret`) for keyring storage and Polkit (`pkexec`) for device-owner unlock, along with App Master Password and Per-Note Password support.

### Windows

Download `Kagoz_0.1.0-beta.3_x64-setup.exe` from the [latest release](https://github.com/tamzidpeace/chirkut/releases/latest) and run the installer. Because the installer is not code-signed yet, Windows SmartScreen may show a warning; click More info, then Run anyway. The Windows backend uses SQLite encryption, Windows Credential Manager (`keyring`), App Master Password, and Per-Note Password. Windows Hello unlock is planned next.

### Android

1. Download `Kagoz_0.1.0-beta.3_android-arm64.apk` from [Releases (`v0.1.0-beta.3`)](https://github.com/tamzidpeace/chirkut/releases/tag/v0.1.0-beta.3).
2. Transfer or open the file on your Android device and allow Install unknown apps if prompted.
3. Android runs in a single-window responsive layout with App Master Password and Per-Note Password encryption. Hardware Android Keystore biometric unlock is planned next.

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
- [ ] Native hardware biometrics: Android Keystore biometric unlock and Windows Hello (WinRT)
- [ ] iOS and iPadOS app: Touch ID / Face ID unlock via Keychain, when needed
- [ ] Cloud sync: optional end-to-end encrypted sync across desktop and mobile when needed, keeping local SQLite storage as the default
- [ ] Android release signing: dedicated release keystore for Play Store distribution and clean upgrades

## License

MIT License. See [LICENSE](LICENSE). Built by [Arafat Kamal](https://github.com/tamzidpeace).
