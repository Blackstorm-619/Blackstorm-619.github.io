# 0018: Motion: CSS, the Web Animations API and a `useInView` hook (no GSAP)

- Date: 2026-12-24
- Status: Accepted

## Context
The redesign adds scroll reveals, expanding rows, a sliding tab indicator, a case-study drawer, magnetic and fill-sweep buttons, a cursor-tracked glow on cards and an interactive intro (0019). It has to stay fast, accessible and usable on touch screens, and work in both the Pages and the Docker build.

## Decision
- **Tools:**
  - CSS transitions and `@keyframes` for state changes (hover, open/closed, active tab).
  - The Web Animations API (`element.animate()`) where JS has to choose the values, such as staggered reveals or the drawer opening from a row.
  - A small `useInView` hook (one `IntersectionObserver`) that marks elements as revealed when they scroll into view.
  - Plain canvas 2D for the intro (0019).
- **Shared building blocks** in `web/src/lib/motion.ts` and `web/src/hooks/`: the `useInView` hook, a `usePrefersReducedMotion` hook, and easing and duration tokens in `:root` (`--ease-out`, `--ease-in-out`, `--dur-fast`, `--dur-base`, `--dur-slow`). Custom cubic-bezier curves only, no `linear` for UI motion.
- **Rules** (also enforced by the code-reviewer agent):
  - Animate only `transform`, `opacity` and `clip-path`; never `transition: all`. Exception: a CSS variable that sets the position of the card glow's gradient, updated at most once per frame.
  - Every animation has a `prefers-reduced-motion: reduce` path. Content then appears immediately in its final state, and the intro is skipped.
  - Hover-only effects sit inside `@media (hover: hover) and (pointer: fine)`. The same content and actions work by tap and keyboard, with `:focus-visible` styles.
  - Animation frames, observers and listeners are cleaned up on unmount. Pointer work is throttled to one `requestAnimationFrame`.
- **No-JS safety:** reveal styles apply only after a `js` class is set on `<html>`, so content is never stuck hidden if a script fails.

## Alternatives rejected
- **GSAP with ScrollTrigger:** free now, but about 45 KB gzipped. Its strengths (pinned and scrubbed scroll scenes, timelines) aren't in the plan. Revisit if a pinned scroll scene is added.
- **Motion (formerly Framer Motion):** convenient in React, but a large dependency for effects that CSS and the Web Animations API already cover.

## Consequences
- No animation library in the bundle. Animation code is ours to maintain, so the shared building blocks must stay small and tested by hand in milestone 10.
- The Web Animations API is supported in all current browsers. No fallback is planned for very old ones; they just see the content without animation.

## Implementation note (2026-12-24, milestone 3)
- Files: `web/src/lib/motion.ts` (easing and duration constants, `prefersReducedMotion()`, `installPointerEffects()`), `web/src/hooks/useInView.ts`, `web/src/hooks/usePrefersReducedMotion.ts`, `web/src/components/Reveal.tsx`, and the button, `.glow-card` and `[data-reveal]` styles in `index.css`.
- `installPointerEffects()` is one delegated `pointermove` listener for the whole page (mouse only, one frame at a time). Every enabled `.button` is magnetic automatically; other elements opt in with `data-magnetic`. Cards opt in to the glow with the `glow-card` class.
- `useInView` uses threshold 0 with a bottom margin of -10%, so sections taller than the screen still reveal.
- Reveal wrappers are transformed until revealed, so fixed-position elements (navbar, drawer, intro) must sit outside them.

## Implementation note (2026-12-24, before milestone 5)
- **Reveals replay** (user request): sections hide again when they leave the viewport and reveal again when they come back. The first reveal rises 24px over `--dur-slow`; later ones move 10px over `--dur-base`, from the side the section left by (down from above when scrolling back up). `useInView` now defaults to `once: false` and reports `above`; `Reveal` sets `data-reveal-again` and `data-reveal-from`. Inner staggers (the hero's lines) follow the same attributes and stagger only on the way in.
- **Navbar indicator** (milestone 5): one highlight layer, as wide as the link list's scrollable content, clipped to the target link with an animated `clip-path` (`inset(... round ...)`), so it slides between links of different widths without animating layout.
