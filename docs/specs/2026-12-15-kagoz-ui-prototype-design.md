# Kagoz — UI Prototype Design Specification

- **Date:** 2026-12-15
- **App Name:** Kagoz (`com.curiousarafat.kagoz`)
- **License:** MIT
- **Phase:** Phase 1 — Interactive Frontend Prototype (Option A: React + Vite + TypeScript + Tailwind CSS v4 + TipTap)
- **Target Platforms:** macOS first (Apple Silicon / Intel), followed by Linux desktop (Ubuntu/Wayland), Windows, and mobile-ready responsive layout (Android & iOS).

---

## 1. Product Goal & Why

Kagoz is an open-source, privacy-first, local-first sticky notes app that blends lightweight floating sticky notes (per-note paper tint, font family, font size, pop-out windows) with zero-knowledge vault security (per-note DEK encrypted with AES-256-GCM in SQLite WAL mode).

This Phase 1 prototype builds the production frontend directly against clean repository and platform interfaces (`NoteRepository`, `PlatformAdapter`) so that Phase 2 Tauri v2 + Rust integration swaps the mock adapter for real `invoke()` calls with zero throwaway UI code.

---

## 2. Aesthetic Direction & Mobbin Pattern Grounding

**Direction:** *"Refined Tactile Paper"* — Muji/Midori archival stationery meets a whisper-quiet macOS native utility.

Patterns grounded from Mobbin references:
- **Whisper-quiet header & bottom-floating formatting pill (Obvious):** Uncluttered top editor chrome (`Edited ...` + compact utility icons), date/pin-grouped sidebar, and a centered floating pill toolbar at the bottom of the canvas so the paper surface breathes.
- **Frosted lock curtain with compact card & keycap badges (Fabric):** Selecting a locked note blurs/frosts the tinted paper surface and centers a crisp unlock card with `ESC` and `⌘↵` keycap hints; plaintext is never rendered until unlocked.
- **Circular pastel swatch popover & subtle save status (Evernote):** Clean circular swatch selector in a floating popover and an understated `All changes saved` indicator at the bottom corner.
- **Compact `S M L XL` segmented typography bar & floating sticky elevation (Fabric):** Fast segmented font-size picker paired with tactile, elevated pop-out cards.

---

## 3. Bilingual Support (`en` / `bn`) & Typography

- Instant runtime toggle (`EN / বাং`) in the sidebar footer, persisted in `AppSettings`.
- All UI labels, placeholders, relative timestamps (with Bengali numerals `০-৯`), tooltips, lock screens, and demo notes support both English and Bengali.
- **Fonts:**
  - `sans`: `Plus Jakarta Sans` + `Hind Siliguri`
  - `serif`: `Newsreader` + `Noto Serif Bengali`
  - `mono`: `JetBrains Mono` + `Hind Siliguri`
  - `hand`: `Kalam` + `Hind Siliguri`
- **Font Sizes:** `S` (`14px`), `M` (`16px`), `L` (`18px`), `XL` (`21px`) with `1.72` line-height so Bengali conjuncts and vowel signs (*matras*) never clip.

---

## 4. Curated Sticky Paper Palette (Light & Dark)

Six calibrated archival tints (`paper`, `butter`, `sage`, `mist`, `blush`, `clay`) with dedicated Light and Dark tokens for canvas background, hairline border, sidebar swatch dot, hover surface, and pop-out header tint, overlaid with a subtle SVG paper-grain texture.

---

## 5. Core Features & Flows in Prototype

1. **Two-Pane Main Workspace (`Sidebar` + `EditorPane`):**
   - Left sidebar (`272px` desktop, slide-over drawer `< 768px`) with macOS traffic-light space reservation, `+ New Note`, `⌘K` instant search, `Pinned` and `Notes` groups, lock indicator, pop-out indicator, theme toggle (`Light`/`Dark`), and language toggle (`EN`/`বাং`).
   - Reopens `lastSelectedNoteId` automatically on startup.
2. **TipTap Rich Text + Markdown Shortcuts:**
   - Headings (`H1`–`H3`), bold, italic, underline, strikethrough, bullet list, ordered list, interactive nested checklists, code block, and links, controlled via Markdown input rules or the bottom-floating formatting pill.
3. **3-Mode Lock/Unlock Simulation:**
   - `none`: Plain note.
   - `note_password`: Per-note password (demo pre-seeded password: `kagoz`).
   - `master_password`: Shared app master password (demo password: `master`; unlocking once unlocks all master-protected notes for the session).
   - `device_biometric`: Simulated Touch ID / Device Auth prompt via `PlatformAdapter`.
   - Locked note snippets are masked in the sidebar so locked content never leaks.
4. **Live-Synced Pop-Out Sticky Windows (`PopoutStickyWindow`):**
   - Clicking `↗ Pop Out` opens an independent, draggable, resizable floating sticky window styled in that note's exact color, font, and size, bidirectionally synced in real time with the main editor.

---

## 6. Backend-Ready Adapter Boundaries (Phase 2 Tauri v2)

- `NoteRepository` (`src/lib/repository.ts`): Currently implemented by `MockNoteRepository` (`localStorage`). Phase 2 replaces it with `TauriNoteRepository` invoking Rust commands backed by `rusqlite` (WAL mode), `aes-gcm`, and `argon2`.
- `PlatformAdapter` (`src/lib/platform.ts`): Currently simulated in-browser. Phase 2 delegates biometric/device auth to macOS `LocalAuthentication` (`LAContext`) + Keychain, Linux `polkit`/`fprintd` + Secret Service, Windows Hello, and `tauri-plugin-biometric` on mobile, and delegates pop-outs to `WebviewWindow`.
