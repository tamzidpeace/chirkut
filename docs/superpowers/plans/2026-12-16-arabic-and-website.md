# Arabic support and GitHub Pages website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add Arabic with RTL to the Kagoz app, and publish a trilingual static website on GitHub Pages.

**Architecture:** Extend the existing `AppLanguage`/`DICTIONARY` i18n with `ar`, drive layout direction from `dir` on `<html>`, and convert physical `left/right` classes to logical ones. The website is hand-written static HTML and CSS under `site/`, deployed by a Pages workflow.

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4, Tauri v2, plain HTML/CSS, GitHub Actions Pages.

**Spec:** `docs/superpowers/specs/2026-12-16-arabic-and-website-design.md`

## Global Constraints

- `AppLanguage = 'en' | 'bn' | 'ar'`; Rust backend untouched.
- `dir="rtl"` on `<html>` for `ar`; Tailwind logical utilities only.
- Arabic-Indic digits for relative time.
- Site content must be readable without JavaScript; one `h1` per page; `hreflang` en/bn/ar/x-default.
- Live URL `https://tamzidpeace.github.io/kagoz/`.

## Review Focus

- A missing key in `ar` fails `tsc` (Translations interface) and `scripts/check-i18n.mjs`.
- Relative time for 0, 1, 59 minutes and "yesterday" renders Arabic text and digits.
- Sidebar and editor popovers do not overlap or clip in RTL (visual check).
- Existing `en` and `bn` behavior is unchanged (`pnpm build` passes).
- Every site page links to the other two languages and to a valid download URL.

### Task 1: Arabic i18n core

**Files:** Modify `src/types/note.ts`, `src/lib/i18n.ts`, `src/lib/theme.ts`. Create `scripts/check-i18n.mjs`.

**Produces:** `toArabicDigits(value: number | string): string`, `isRtl(lang: AppLanguage): boolean`, `languageDir(lang: AppLanguage): 'ltr' | 'rtl'`, `DICTIONARY.ar`.

- [ ] Write `scripts/check-i18n.mjs` that asserts `ar` has every key of `en`, and `toArabicDigits(2026) === '٢٠٢٦'`. Run it: FAIL.
- [ ] Add `'ar'` to `AppLanguage`, `ar` dictionary, helpers, Arabic labels in `theme.ts`, Arabic branch in `formatRelativeTime`.
- [ ] Run `pnpm run typecheck` and the check script: PASS.
- [ ] Commit.

### Task 2: RTL layout and language switch

**Files:** Modify `src/App.tsx`, `src/components/NativeStickyWindow.tsx`, `src/components/Sidebar.tsx`, `EditorPane.tsx`, `PopoutStickyWindow.tsx`, `src/index.css`, `index.html`.

**Consumes:** `languageDir` from Task 1.

- [ ] Set `document.documentElement.dir = languageDir(language)` beside `lang` in both windows.
- [ ] Add third switch button `عربي` in Sidebar.
- [ ] Convert physical left/right classes to logical ones (`start-*`, `end-*`, `ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`).
- [ ] Add Arabic Google Fonts and `:lang(ar)` font stack.
- [ ] `pnpm run typecheck && pnpm build`: PASS. Visual check in `pnpm dev` with Arabic selected, including editor list and checklist.
- [ ] Commit.

### Task 3: Website pages and styling

**Files:** Create `site/index.html`, `site/bn/index.html`, `site/ar/index.html`, `site/assets/style.css`, `site/assets/site.js`, screenshots, `site/404.html`.

- [ ] Write the stylesheet from the Mobbin-derived design (floating pill nav, serif hero, feature grid, OS-aware download block), light and dark.
- [ ] Write the three pages with identical structure and per-language copy and SEO meta.
- [ ] Add `site.js` for OS detection and theme toggle.
- [ ] Add `scripts/check-site.mjs`: every page has one `h1`, hreflang triple, canonical, and all local links resolve. Run: PASS.
- [ ] Open the pages in a browser, capture screenshots for each language, fix layout issues.
- [ ] Commit.

### Task 4: SEO files and Pages deployment

**Files:** Create `site/robots.txt`, `site/sitemap.xml`, `.github/workflows/pages.yml`.

- [ ] Add robots, sitemap with hreflang alternates, and the workflow.
- [ ] Re-run `scripts/check-site.mjs`: PASS.
- [ ] Commit.

### Task 5: Docs, version, merge, release

**Files:** Modify `README.md`, `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`.

- [ ] README: Arabic and website sections.
- [ ] Bump to `0.1.0-beta.3`.
- [ ] Run `pnpm run typecheck && pnpm build` and `cd src-tauri && cargo test`: PASS.
- [ ] Push branch, merge to `main`, push, enable Pages, run the Pages workflow, check the live URL returns 200 for all three pages.
- [ ] Tag `v0.1.0-beta.3`, run the release workflow for desktop, build and attach Android APK, update checksums and notes, mark latest.
