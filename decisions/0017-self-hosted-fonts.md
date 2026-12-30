# 0017: Fonts: Space Grotesk, Inter and JetBrains Mono, self-hosted

- Date: 2026-12-24
- Status: Superseded by 0027.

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

## Update (2026-12-25, user request): shared editorial type tokens
New `:root` tokens in `web/src/index.css`, so every section uses the type of Experience and Interests: `--text-title` (content titles, `clamp(1.35rem, 1.1rem + 1vw, 2.15rem)`), `--text-body` (body copy, `clamp(0.95rem, 0.9rem + 0.25vw, 1.05rem)`), `--text-label` (0.75rem mono labels), `--tracking-tight` (-0.02em), `--tracking-label` (0.1em), `--leading-tight` (1.12), `--leading-body` (1.65, also the page default), `--measure` (60ch) and `--rule-width` (2.5rem). Fonts are unchanged: Space Grotesk for headings, Inter for body, JetBrains Mono for labels, tags, metadata and now buttons.
