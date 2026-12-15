# Kagoz (কাগজ)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release: macOS Beta](https://img.shields.io/badge/macOS-v0.1.0--beta.1%20(x64)-orange.svg)](https://github.com/tamzidpeace/kagoz/releases)

**Kagoz** is a free, open-source, privacy-first sticky notes app with native English & Bengali (`বাংলা`) support, built with **Tauri v2**, **Rust**, **React**, **TypeScript**, **Tailwind CSS v4**, and **SQLite**.

It gives you a calm paper-inspired workspace for organizing notes, popping any note out into an Always-on-Top floating sticky window that stays live-synced across windows, and encrypting sensitive notes locally using per-note keys.

---

## Screenshots

| Light Workspace (English + বাংলা) | Dark Mode + Floating Sticky Note |
| :---: | :---: |
| ![Kagoz Light Workspace](docs/screenshots/kagoz-light.png) | ![Kagoz Dark Mode with Floating Sticky](docs/screenshots/kagoz-dark-sticky.png) |

---

## Features

- **Native Multi-Window Sticky Notes**: Pop out any note into a borderless floating sticky window with **Always-on-Top** toggle and real-time sync across windows.
- **Per-Note Encryption**: Each locked note gets its own random 32-byte Data Encryption Key (DEK) and **AES-256-GCM** content encryption, with **Argon2id** (`m=65536`, `t=3`, `p=1`) key wrapping and plaintext zeroing when locked.
- **Flexible Unlock Modes**:
  - **macOS Touch ID / Device Password** (`LocalAuthentication` + macOS Keychain)
  - **App Master Password** (one password across protected notes)
  - **Per-Note Password** (independent password & optional hint per note)
- **Rich Text Editor (TipTap)**: Live markdown shortcuts, headings (`H1`–`H3`), bold, italic, underline, strikethrough, bullet/numbered lists, interactive checklists, inline code, links, and undo/redo.
- **Paper Themes & Typography**: Light and Dark app themes, 6 paper color tints (`paper`, `butter`, `sage`, `mist`, `blush`, `clay`), 4 font families (`Sans`, `Serif`, `Mono`, `Hand`), and 4 size presets.
- **Bilingual UI (English & বাংলা)**: Instant switcher between English and Bengali interfaces with Bengali typography (`Hind Siliguri`, `Noto Serif Bengali`).
- **100% Local-First**: Stored locally in SQLite (WAL mode) with zero telemetry, zero accounts, and zero cloud lock-in.

### Keyboard Shortcuts

| Action | Shortcut |
| --- | --- |
| New Note | `⌘N` / `Ctrl+N` |
| Search Notes | `⌘K` / `Ctrl+K` |

---

## Installation (macOS — Beta, Intel `x86_64`)

1. Download **`Kagoz_0.1.0-beta.1_x64.dmg`** from [Releases](https://github.com/tamzidpeace/kagoz/releases).
2. Open the `.dmg` and drag **Kagoz** into your **Applications** folder.
3. **First-launch Gatekeeper step (macOS 15+):**
   This beta build is ad-hoc signed (without a paid Apple Developer ID certificate), so macOS will block the first launch with an unidentified developer warning. On **macOS 15 and later**, right-click → Open no longer bypasses Gatekeeper. Use either option:
   - Run this in Terminal after copying the app into Applications:
     ```bash
     xattr -dr com.apple.quarantine /Applications/Kagoz.app
     ```
   - Or open **System Settings → Privacy & Security**, scroll down, and click **Open Anyway** next to the notice for `Kagoz.app`.

   After the first launch, Kagoz opens normally.

4. *(Optional)* Verify the download checksum against `SHA256SUMS.txt` from the release assets:
   ```bash
   shasum -a 256 -c SHA256SUMS.txt
   ```

> **Apple Silicon (`M1`/`M2`/`M3`/`M4`) Note:** This initial beta targets Intel `x86_64` and runs on Apple Silicon Macs via Rosetta 2. Native `arm64` macOS and Linux builds are next on the roadmap.

---

## Build from Source

### Prerequisites

- **Node.js 22+** and **pnpm** (`corepack enable`)
- **Rust stable** (`rustup`)
- **macOS:** Xcode Command Line Tools (`xcode-select --install`) for `LocalAuthentication.framework` and `cc`

### Run & Package

```bash
# Install frontend dependencies
pnpm install

# Launch in Tauri development mode
pnpm tauri dev

# Build production .app and .dmg bundle
pnpm tauri build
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

- [x] **v0.1.0-beta.1** — macOS Intel (`x86_64`) Beta release (`.dmg`, Touch ID / Keychain, multi-window sticky notes, bilingual EN/বাংলা UI)
- [ ] **Linux desktop support** — `.deb` / `.AppImage` packaging, Secret Service keyring + auth integration, Wayland/X11 sticky window verification
- [ ] **macOS Apple Silicon (`aarch64`)** native universal/arm64 release
- [ ] **Windows & Mobile** support built on the shared `core/` architecture

---

## License

MIT License — see [LICENSE](LICENSE). Built by [Arafat Kamal](https://github.com/tamzidpeace).
