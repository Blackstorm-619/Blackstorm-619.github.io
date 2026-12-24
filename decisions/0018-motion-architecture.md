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

## Update (2026-12-24, user request): Experience as a scroll-linked horizontal track
Replaces milestone 6's two-column tabs (inspired by kocoro.co):
- **Wide screens with motion:** the Experience cards sit side by side in a sticky, full-height viewport inside a taller section (one screen plus the track's overflow). Scrolling down moves the track left, 1 px across per 1 px down, with `transform: translate3d()`; a cyan hairline (`scaleX`) shows progress.
- **Performance:** one passive `scroll` listener, throttled to one `requestAnimationFrame`. Layout (track overflow, the section's document offset via `offsetTop`, which ignores the Reveal transform) is measured only on resize, through a `ResizeObserver` on the track and `<body>`. Each frame only writes two transforms; no React re-renders.
- **Fallbacks:** narrow screens (≤ 760px) get a native horizontal scroll-snap row; wide screens with reduced motion (and before the script runs) get a static grid. The mode follows `(min-width: 761px) and (prefers-reduced-motion: no-preference)` live.
- Cards show everything (no hover needed) and use `glow-card`. Highlights stay in a strip below.

## Update (2026-12-24, user request): Experience as a fading stage with a bottom timeline
Replaces the horizontal card track above (kocoro.co feel, less boxy):
- **Wide screens with motion:** a sticky full-screen stage shows one entry at a time, newest first. The section is one screen tall plus 0.9 of a screen per further entry. Scroll position maps to a point on the timeline: an entry is fully shown within 0.2 of its point and gone by 0.45, so two entries never overlap (a short gap at the midpoint). Leaving entries drift up 14px as they fade; arriving ones settle up into place. Inactive entries get `aria-hidden` and `pointer-events: none`.
- **Bottom timeline:** one clickable node per entry on a hairline that fills with cyan (`scaleX`); the active node is cyan (`aria-current="step"`). Clicking smooth-scrolls to that entry's point.
- **Same performance pattern:** passive `scroll` listener, one `requestAnimationFrame`, geometry cached on resize; per frame only `opacity`/`transform` writes, plus attribute changes when the active entry changes. No React re-renders.
- **Fallbacks:** narrow screens, short screens (under 640px tall, where an entry could be clipped) and reduced motion (and before JS) show every entry in a vertical timeline (hairline with cyan dots); the bottom timeline is hidden there.
- **Style:** no card boxes. Entries and Highlights sit on the background with hairlines and short cyan rules; a static, wide cyan radial wash sits behind the stage. The shared `.glow-card` cursor glow is now a 640px circle at lower opacity (`--accent-ambient`, 0.07) for a soft ambient spread.

## Update (2026-12-24, user request): one full-screen stage at every size
Replaces the fallbacks in the note above (vertical timeline, 640px height cutoff):
- **Full-screen at any size:** the Experience viewport is `100dvh` (`100vh` fallback): navbar room at the top, the stage (`flex: 1; min-height: 0`) in the middle, the horizontal timeline at the bottom. No layout switching by width or height.
- **Fluid sizing:** padding, gaps and type scale with `clamp()` on `vw` and `vh`; the title is `clamp(1.35rem, min(2.6vw, 4.2vh), 2.15rem)`, line-height 1.12. As a last resort on very small screens, a slide scrolls inside itself (`overflow-y: auto`) instead of clipping.
- **Timeline labels:** full titles on wide screens, `shortTitle` at 760px and below; one line each, never wrapping.
- **Reduced motion:** the same stage and timeline, without pinning or fades: one screen tall; clicking a node or pressing Left/Right swaps the slide at once. With motion, Left/Right on the timeline scroll smoothly to the previous or next slide.
- Inactive slides are `inert` (unfocusable, hidden from assistive tech) as well as `aria-hidden` with `pointer-events: none`, so links on hidden slides can't be tabbed to.
- Experience is no longer wrapped in `Reveal`; it manages its own motion.

## Update (2026-12-24, user request): Experience slides drift sideways
- Slides now drift along the timeline's axis instead of vertically: going forward, the outgoing slide fades out drifting left (up to 32px) and the next one fades in from 32px to the right; scrolling back mirrors it, because the offset follows the scroll position only. The fade windows (full within 0.2 of a slide's point, gone by 0.45) are unchanged, so the midpoint gap stays.
- The stage has `overflow-x: clip`, so the drift never adds a horizontal scrollbar. Still only `opacity` and `transform` per frame, no React re-renders, and reduced motion still swaps slides instantly with no drift.
- **Case-study drawer:** the scrim fades (`opacity`) without a `backdrop-filter` blur, which would be recomputed on every frame of the fade.

## Update (2026-12-24, milestone 8): Interests motion
- **Vinyl shelf:** the selected sleeve rises 14px and its record slides out of the top (`transform`). The record spins (CSS `rotate` animation) only while Spotify reports playback; paused or reduced motion: still.
- **Poster loops:** each frame's list is drawn twice and the track moves by `translate3d(0, -50%, 0)` in a linear infinite animation (4.5 s per item). Spacing sits inside the items, so both copies have the same height and the loop is seamless. It pauses on hover or `:focus-within`, and while the frames are off screen (`useInView`). Reduced motion: no loop; the frame becomes a still, scrollable column without the copy.
- **Figurines:** hover or keyboard focus lifts the figurine 12px; a separate inner wrapper bobbles (`perspective()` with small `rotateZ`/`rotateY`), once on hover or focus (a lingering hover ends upright; leaving mid-wobble resets it at once). The pedestal's cyan rim glow fades in (`opacity`). Reduced motion: no lift, no bobble.

## Update (2026-12-24, user request): physics poster loops and the centred record
- **Poster loops are now driven by `requestAnimationFrame`** instead of a CSS marquee: each frame writes `translate3d(0, offset, 0)` to its track and wraps the offset by half the track height, both ways (the list is still drawn twice). Velocity eases exponentially (`VELOCITY_DAMPING`) toward the idle drift (`BASE_SPEED`, slowed to `HOVER_SPEED_FACTOR` = 0.28 under a mouse instead of stopping). Mouse and pen drags scrub 1:1, and the release speed becomes momentum (capped at `MAX_SCROLL_SPEED`) that glides back to the drift. Once a frame is clicked or focused, the wheel and Up/Down arrows scroll it (Escape or Tab gives the wheel back to the page); otherwise the wheel scrolls the page. Touch keeps page scrolling (`touch-action: pan-y`), so no frame traps it. Each frame runs only while on screen (`IntersectionObserver`); no React re-renders per frame. Reduced motion: no drift, a plain scrollable column. Tuning constants are at the top of `PosterLoops.tsx`.
- **Music layout:** the selected song's cover sits large in the centre with the record half out to its right; switching songs replays a short entrance (cover fades and scales in, the record slides out again; `opacity`/`transform`). The record spins only while Spotify reports playback. The thumbnails sit slightly overlapping between two slim rails; the selected one rises 8px with a cyan ring. Reduced motion: no entrance, no spin, instant swaps. This replaces the sleeve-pops-up rack above.

## Update (2026-12-24, user request): Interests as a full-screen deck; shared deck engine
- **Shared engine:** Experience's stage code moved unchanged into `web/src/lib/deck.ts` (`runStage`) and its layout and timeline styles into `components/Deck.module.css`, so Experience and Interests use one implementation. The only addition is an optional `onActive(index)` callback, called when the active slide changes (never per frame).
- **Interests deck:** the same pinned `100dvh` stage, sideways fades (outgoing drifts 32px left, incoming arrives from 32px right, mirrored when scrolling up) and bottom timeline (←/→ keys, cyan fill) as Experience, with three slides: Music, Watch (Movies, Anime and Games side by side, three narrow columns on phones) and Sports. Not wrapped in `Reveal` (sticky). Inactive slides are `inert` and `aria-hidden` with `pointer-events: none`; the poster loops stop while Watch isn't the active slide. The unfocused wheel still scrolls the page through the deck. Reduced motion: the same stage and timeline, unpinned, with instant swaps.
- **Compact Music column:** player, cover and tray share one centred column, `min(100%, 420px)` wide and never narrower than 280px. The cover is `clamp(116px, 19vh, 168px)`, so the whole column fits a 1280×600 window. The tray is about 72px tall including its rails, and the selected thumbnail rises 5px.

## Update (2026-12-25, user request): one editorial language, Music tray proportions
- **Shared classes** in `index.css`: `.section-title` is now the section label everywhere (short cyan rule + small uppercase mono), including the Experience and Interests deck titles; `.prose` (body size, 1.65 leading, 60ch, secondary ink) for the About bio and Contact intro; `.tag-list` (open hairline mono pills) for the Hero skills and About skills; `.site-footer` (replaces the footer's inline style). Buttons use the mono label type; secondary buttons are transparent hairlines instead of filled boxes. Sections get the same soft cyan wash as the decks (full-bleed, `closest-side`, so it fades before any edge; `main` has `overflow-x: clip`, which keeps `position: sticky` working). The case-study drawer panel is the open dark canvas with the same wash instead of a grey surface. No motion changed.
- **Music tray:** 80px tall, as wide as the player. The thumbnails (64px) hang between the two rails and run on under the bottom rail; the rails are drawn in front of them. The tray is pulled up so its top rail crosses the bottom edge of the featured cover, so cover, record and tray read as one piece; the title + status label now sits under the tray.

## Update (2026-12-25): polish (milestone 10)
- Deck timeline: inactive labels lose their 55% opacity (about 3:1 contrast, too low for small text) and use the full secondary ink (about 8:1). The active one still stands out in primary ink with the cyan dot. Nothing on the node animates any more.
- Deck slides have 0.5rem padding inside, so keyboard focus outlines on poster frames, jerseys and links aren't clipped by the slide's own scroll box. It's padding, not a negative margin: the stage clips sideways, so room has to be inside the slide.
- Music tray at 640px and below: thumbnails stay 44px and the tray scrolls sideways (snap, hidden scrollbar, the cut-off cover at the edge shows there is more). The list keeps room above and below so the lifted thumbnail, its ring and the focus outline aren't clipped. The Retry button is a 44px target beside the placeholder text.
- Navbar blur kept: it only repaints the strip under the pill, the decks animate only transform and opacity, and there's no jank on the target machine. Revisit if a low-end phone stutters.
