# Arabic support and GitHub Pages website: design

## Intent

Kagoz already ships English and Bengali. Arabic widens the audience and makes the "no free sticky note app has all of this" pitch stronger. A dedicated public website gives the project a searchable home with feature details and an installation guide, in the same three languages.

## Goals

- Arabic (`ar`) is a third UI language with correct right-to-left (RTL) layout on desktop and Android.
- A static HTML and CSS website on GitHub Pages in English (`/`), Bengali (`/bn/`) and Arabic (`/ar/`), with the best SEO we can get without a framework.
- README and docs describe both.
- Everything lives on one branch, `feat/arabic-and-website`, merged to `main` at the end.

## Non-goals

- No cloud sync work. The site and README only say it is planned.
- No new app features beyond Arabic and RTL.
- No site build tooling, no JavaScript framework, no analytics.
- No native-speaker translation review yet. Arabic copy is Modern Standard Arabic written by us and flagged for review.

## Constraints

- `AppLanguage` becomes `'en' | 'bn' | 'ar'`. The Rust backend stores `language` as a plain string, so no migration is needed.
- RTL uses `dir="rtl"` on `<html>` plus Tailwind logical utilities (`start-*`, `end-*`, `ms-*`, `me-*`). About 14 physical `left`/`right` classes must be converted.
- Arabic-Indic digits (٠١٢٣) in relative time, like the existing Bengali digits helper.
- Fonts: Noto Naskh Arabic for body and a UI-friendly Arabic sans (IBM Plex Sans Arabic) loaded from Google Fonts, the same way existing fonts load.
- The site must work with no JavaScript for content and SEO. JavaScript is allowed only for OS detection on the download button and the theme toggle.
- Site design comes from Mobbin references: floating pill nav and serif headline with a window screenshot hero (mymind, Craft), an icon feature grid (Craft), and a centered OS-aware download block with a compatibility note (Linear).
- Hard Git Rule override: the user granted commit, merge, push and release permission for this session only.

## Approaches considered

1. **Hand-written static HTML per language (chosen).** Three copies of each page, shared `style.css`. Best SEO (real server-rendered text, `hreflang`, per-language `<title>` and meta), zero build step, trivially hosted by Pages. Cost: copy edits must be made three times.
2. A static site generator (Astro or 11ty) with shared templates. Less duplication, but adds a build and a workflow dependency the user did not ask for.
3. A single-page site that swaps language with JavaScript. Poor SEO because crawlers see one language.

Approach 1 fits the stated goal (SEO first) and the user agreed to HTML and CSS.

## Design

### App (Arabic)

- `src/types/note.ts`: `AppLanguage = 'en' | 'bn' | 'ar'`.
- `src/lib/i18n.ts`: add `ar: Translations`, add `toArabicDigits`, extend `formatRelativeTime`, add `isRtl(lang)` and `languageDir(lang)` helpers. `DICTIONARY` gains `ar`.
- `src/lib/theme.ts`: `label: Record<AppLanguage, string>` entries (paper colors, fonts) gain Arabic labels.
- `App.tsx` and `NativeStickyWindow.tsx` set `document.documentElement.dir` next to `lang`.
- `Sidebar.tsx`: three-way language switch `EN / বাং / عربي`.
- `index.html` and `index.css`: load Arabic fonts and add `:lang(ar)` font stack.
- Physical `left/right` classes become logical ones. The `PopoutStickyWindow` resize handle moves to the end corner.
- Tests: a TypeScript-free approach is not available (no JS test runner in the repo), so correctness is pinned by `tsc` (the `Translations` interface forces every key to exist in `ar`) plus a small Node script `scripts/check-i18n.mjs` that checks key parity and digit conversion, and a visual check of the running app in RTL.

### Website (`site/`)

```
site/
  index.html          English
  bn/index.html       Bengali
  ar/index.html       Arabic (dir="rtl")
  assets/style.css    one stylesheet, logical properties, light and dark
  assets/site.js      OS detection, theme toggle (progressive enhancement)
  assets/*.png|svg    screenshots, icon, social card
  robots.txt
  sitemap.xml         lists all three URLs with hreflang alternates
  404.html
```

Page sections: floating nav with language links, hero (headline, subhead, download button, screenshot), "why Kagoz" comparison (the USP), feature grid, platform matrix, installation guide per OS, security details, roadmap (cloud sync planned), footer with GitHub and license.

SEO: unique `<title>` and meta description per language, canonical URL, `hreflang` x-default/en/bn/ar, Open Graph and Twitter tags, JSON-LD `SoftwareApplication`, semantic headings, one `h1` per page, `sitemap.xml`, `robots.txt`, descriptive alt text.

Deployment: `.github/workflows/pages.yml` uploads `site/` with `actions/upload-pages-artifact` and `actions/deploy-pages` on pushes to `main` that touch `site/`, and on manual dispatch. Pages is enabled with the GitHub Actions source through `gh api`. The live URL is `https://tamzidpeace.github.io/kagoz/`.

### Docs and release

- README: add Arabic to languages, add a website link and badge.
- Version bump to `0.1.0-beta.3` in `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`. Desktop builds come from the GitHub Actions matrix. Android APK is built locally. Release notes mention Arabic and the website.

## Left to the builder

Exact Arabic wording of each UI string, the screenshot choice, and CSS details, within the constraints above. Arabic copy is marked for native-speaker review in the release notes.
