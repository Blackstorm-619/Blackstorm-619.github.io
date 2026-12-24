# 0017: Fonts: Space Grotesk, Inter and JetBrains Mono, self-hosted

- Date: 2026-12-24
- Status: Accepted

## Context
The site uses system fonts only. The redesign needs a display font for headings, a readable body font and a monospace font for code-style details (tags, metrics, terminal-style previews). Three pairings were offered:
- **A.** Space Grotesk / Inter / JetBrains Mono: technical, geometric
- **B.** Syne / Manrope / IBM Plex Mono: bold, editorial
- **C.** Instrument Serif / Inter / JetBrains Mono: serif headings, kocoro-like

## Decision
- **Pairing A.** Tokens: `--font-display` (Space Grotesk), `--font-body` (Inter), `--font-mono` (JetBrains Mono), each followed by a system-font fallback stack.
- **Self-hosted** with the variable-font packages from Fontsource (`@fontsource-variable/space-grotesk`, `/inter`, `/jetbrains-mono`), imported once in `web/src/main.tsx`. Vite copies the `.woff2` files into `dist/` with hashed names, so they get the long cache headers that nginx and Pages already give assets, and they follow the base path.
- The packages' `@font-face` rules use `font-display: swap` and `unicode-range`, so a browser downloads only the Latin files for this English site.

## Alternatives rejected
- **Google Fonts `<link>`:** an extra connection to a third party on every visit, which also sees visitors' IP addresses, and a render-blocking stylesheet.
- **Pairings B and C:** the user chose A.
- **Static font files per weight:** variable fonts cover every weight in one file per font.

## Consequences
- Three new npm dependencies (fonts only, no code). Visitors download only the Latin variable files, tens of KB each; the exact total is measured in milestone 10.
- With `swap`, text first shows in the fallback font, then switches. The fallback stacks are chosen to keep that shift small.
- To change a font later: swap the package and its token. No component changes.
