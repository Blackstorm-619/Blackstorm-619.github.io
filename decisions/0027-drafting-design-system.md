# 0027: Drafting design system (light and dark, Archivo, red pencil)

- Date: 2026-12-30
- Status: Accepted. Supersedes 0016 and 0017, and in part 0018 (motion values) and 0020 (visual treatment).

## Context
The dark-only cyan look (0016) and its three-font stack (0017) are being replaced by the drafting redesign (spec `docs/superpowers/specs/2026-12-30-drafting-redesign-design.md`, sections 5 and 6). The new look needs a light mode, a theme toggle, and fewer fonts and sizes.

## Decision
- **Two palettes, one token set.** Light is drafting paper, dark is a blueprint. The tokens are `--paper --surface --ink --ink-muted --rule --grid --pencil --on-pencil`, with the exact values from spec 5.1. `:root` holds light, `:root[data-theme='dark']` holds dark. The accent is a red pencil, used only for results, notes, the primary action and focus.
- **Contrast is checked.** `npm run check:contrast` (`web/scripts/check-contrast.ts`) reads both palettes from `index.css` and fails below 4.5:1 for every text pair. Control borders use `--ink-muted`.
- **One font.** Archivo Variable with the width axis (`@fontsource-variable/archivo/wdth.css`), replacing Inter, Space Grotesk and JetBrains Mono. Sizes: `--text-display` (hero only), `--text-heading`, `--text-body` (17px), `--text-sm` (14px).
- **Shape and motion.** 2px corners on plates, 4px on controls. Durations 140, 180 and 240ms with `--ease-out: cubic-bezier(0.2, 0.7, 0.2, 1)`. Transitions name their properties.
- **Theme engine.** The preference is `system | light | dark`, stored under the `theme` key; a missing key means `system`. An inline script at the top of `<head>` (and in `404.html`) sets `data-theme`, `color-scheme` and `theme-color` before first paint, inside `try/catch` so blocked storage falls back to the system setting. `src/lib/theme.ts` holds the pure logic (tested with `node --test`) and `useTheme()` gives components the current mode.
- **Legacy aliases.** The old token names (`--bg-main`, `--accent`, `--font-mono`, and others) are kept as aliases of the new tokens so existing components still render. Task 5 of the redesign removes them as components are rewritten.

## Alternatives rejected
- **Keeping IBM Plex Mono for labels:** a mono face for small labels is a template tell; one family with tabular figures covers it.
- **A class on `<html>` instead of `data-theme`:** an attribute is easy to observe for `useTheme()` and cannot collide with other classes.

## Consequences
- Components can read the theme through tokens alone, with no per-theme code.
- Until the aliases are removed, some old components show uppercase mono-style rules and cyan-era layout in the new colours. (Update 2026-12-30: the legacy aliases were removed in Task 5; every component now uses the new tokens only.)
- The inline script repeats the small preference logic in plain JS; keep it in step with `theme.ts`.
- Update 2026-12-30 (owner review): the dark `--pencil` is now `#f26060` (was `#ff8466`), a deeper, less pink red that matches light mode's brand red. Dark pencil on paper / surface 5.42 / 4.84, on-pencil on pencil 5.42; every pair still passes 4.5:1. `public/404.html` repeats the token and was updated too.

**Note (2026-12-30):** at the owner's request the three-way System / Light / Dark control became a single sun/moon toggle button (`ThemeControl.tsx`). It shows the theme it switches to (a moon in light mode, a sun in dark mode). A visitor who never presses it still follows the system setting; pressing it saves an explicit light or dark choice, and there is no control to return to "system" (clearing the site's storage does). Screen readers hear a pressed/not-pressed button named "Dark theme".
