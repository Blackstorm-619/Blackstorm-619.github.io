# 0016: Dark-only theme and design tokens

- Date: 2026-12-24
- Status: Superseded by 0027. (Was: supersedes the light/dark part of 0001.)

## Context
The redesign (Phase 6) is a motion-heavy, dark developer portfolio. The current site follows the visitor's `prefers-color-scheme` with a light and a dark palette and an indigo accent. Every animation, glow and contrast check would have to be designed twice. The user gave a fixed palette and wants it in CSS custom properties so colours are easy to try out later.

## Decision
- **Dark only**, on both the GitHub Pages and the Docker build. `color-scheme: dark` on `:root`, so form controls and scrollbars match. The `prefers-color-scheme` blocks are removed.
- **Colour tokens in `:root` of `web/src/index.css`**, exactly as given:

  | Token | Value | Use |
  |---|---|---|
  | `--bg-main` | `#050507` | page background |
  | `--bg-surface` | `#111318` | cards, drawers, navbar |
  | `--border-subtle` | `rgba(255, 255, 255, 0.08)` | hairlines, card borders |
  | `--accent` | `#22D3EE` | links, active states, primary buttons |
  | `--accent-glow` | `rgba(34, 211, 238, 0.35)` | hover borders, card sheen, primary CTA glow. Use sparingly. |
  | `--text-primary` | `#F4F4F5` | headings, body |
  | `--text-secondary` | `#9CA3AF` | supporting text, metadata |

- **Other tokens** in the same place: font families (0017), a type scale, spacing, radii, `--max-width`, and easing curves and durations for motion (0018). Components read tokens and never hard-code colours.
- **Migration:** the old names (`--bg`, `--surface`, `--text`, `--muted`, `--border`, `--accent-contrast`) stay as aliases of the new tokens while components are rebuilt one milestone at a time, and are removed in the final polish milestone.

## Consequences
- One palette to design and check for contrast. Calculated WCAG ratios: `--text-primary` on `--bg-main` 18.5:1; `--text-secondary` on `--bg-main` 8.0:1 and on `--bg-surface` 7.3:1; `--accent` on `--bg-main` 11.3:1. All pass AA (4.5:1) for body text.
- Dark text is needed on cyan buttons: `--bg-main` on `--accent` is 11.3:1, white on `--accent` only 1.8:1.
- Visitors who prefer a light theme don't get one. Revisit if that comes up.

## Update (2026-12-24, milestone 8): material tokens for the Interests shelves
New `:root` tokens in `web/src/index.css`, so the shelves follow palette changes instead of carrying literal shades: `--bg-deep` (recessed frames, vinyl), `--bg-raised` (sleeves, posters, jerseys), `--vinyl-groove`, `--pedestal-top`, `--pin`, `--highlight-faint` (faint white sheen), `--shadow-ink` and `--shadow-soft` (black shadows). The Interests modules use only tokens; the cyan washes are `color-mix()` of `--accent`.

## Update (2026-12-25): old aliases removed (milestone 10)
- `--bg`, `--surface`, `--text`, `--muted`, `--border` and `--accent-contrast` are gone; nothing used them. Components use the semantic names only.
- The Interests materials (vinyl grooves, pedestals, poster pins, deep backgrounds) already use tokens (`--vinyl-groove`, `--pedestal-top`, `--pin`, `--bg-deep`, `--bg-raised`); no literal colours are left in the component CSS. Jersey colours stay in the config, per figure.
