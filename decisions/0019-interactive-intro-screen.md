# 0019: Interactive intro screen on canvas, once per visit

- Date: 2026-12-24
- Status: Accepted

## Context
The user wants a full-screen intro, inspired by programatorio.com, where visitors can play with cursor-reactive elements before entering the site. An intro must not hide content from search engines, slow down the first paint, trap keyboard users, or annoy people who come back.

## Decision
- **An overlay, not a loader.** The page renders underneath as normal. The intro is a fixed layer on top with a `<canvas>`: cyan nodes that drift, react to the pointer (repel or attract within a radius) and draw faint links to nearby nodes. Pointer and touch both work.
- **Entering:** a large Enter button, focused when the intro opens, plus click-anywhere and Enter/Escape keys once it's shown. Leaving fades and clips the overlay away (`opacity`, `clip-path`), then removes it from the page. The intro is marked as a dialog for screen readers, and the page behind is `inert` while it's open.
- **Shown once per visit:** a `sessionStorage` flag is set on entry. Later loads in the same tab skip it. If storage is unavailable, the intro shows and the Enter button still works.
- **Skipped** when `prefers-reduced-motion: reduce` is set, and when JavaScript doesn't run (the overlay is created by script).
- **Performance:** node count scales with screen size and is capped. The canvas uses `devicePixelRatio` (capped at 2), and the frame loop stops when the tab is hidden and when the overlay is removed.

## Alternatives rejected
- **A loader that blocks the page until "ready":** the site is static and loads fast, so this would only add waiting.
- **SVG or DOM elements with physics:** fine for a dozen shapes, slower than canvas for the number of nodes wanted.
- **A physics library (e.g. Matter.js):** about 80 KB for effects simple maths covers.

## Consequences
- First-time visitors need one click or key press to reach the site. Search engines and the first paint are unaffected, because the page is already there.
- To change the look: the node count, colours (read from the CSS tokens) and pointer behaviour are constants at the top of the intro component.

## Implementation note (2026-12-24, milestone 4)
Two changes requested by the user before it was built:
- **No click-anywhere to enter.** Clicking, tapping and dragging on the canvas are for playing with the nodes (drag a node to move and fling it; tap empty space to send a ripple). The intro closes only with the Enter button or the Enter/Escape keys.
- **`?intro=1`** always shows the intro, ignoring the once-per-visit flag, for testing. With reduced motion it still shows, but as a single still frame of nodes that doesn't react to the pointer, with no entrance or exit animation.

Files: `web/src/components/Intro.tsx` (component and canvas simulation; tuning constants at the top), `Intro.module.css`, and `web/src/lib/intro.ts` (`shouldShowIntro()`, `markIntroSeen()`; flag key `portfolio:intro-seen` in `sessionStorage`). `App.tsx` renders the intro outside the Reveal wrappers and puts the page behind it in a `<div inert>` until it closes. Page scrolling is locked while it's open. On close, focus moves to `<main>`, and the hero's reveal waits for the intro to close so it plays as the entrance (`Reveal`'s `active` prop).
