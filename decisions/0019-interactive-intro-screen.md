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

## Tuning update (2026-12-24, user request)
- **Grabbing with a mouse:** the nearest node within `MOUSE_GRAB_RADIUS` is held (eased to a stop, highlighted with a halo) instead of pushed, and the cursor shows `grab` / `grabbing`. Other nodes are pushed in proportion to cursor speed (`MIN_PUSH_SHARE` when slow, full at `SPEED_FOR_FULL_PUSH`). A node just flung is not held again until it leaves the grab radius. Touch behaviour is unchanged.
- **Ripple combo:** taps on empty space within `RIPPLE_COMBO_WINDOW_MS` of the last one escalate force, radius and the ring's brightness and thickness, up to `RIPPLE_COMBO_MAX` (inner rings appear at combos 3 and 5). Grabbing or releasing a node never makes a ripple.
- All values are constants at the top of `Intro.tsx`.

## Update (2026-12-24, user request): no dragging
This replaces the grabbing and dragging parts of the two notes above (implementation note, first bullet; tuning update, first bullet). The ripple combo stays.
- **Dragging is removed** on mouse and touch: no grab radius, no hold on the nearest node, no fling, no `grab`/`grabbing` cursor.
- **Pure repulsion:** the cursor or a moving finger pushes nodes away at full strength whatever the speed (no speed scaling).
- **A tap or click anywhere** on the canvas sends the combo ripple. It never closes the intro; only the Enter button or Enter/Escape do.
- **Livelier motion:** `MAX_SPEED` 8 → 15 (close nodes and combo taps no longer hit the cap early), `DAMPING` 0.975 → 0.989 (less friction, nodes glide), idle drift `MIN_SPEED` 0.12 → 0.2 and starting speed 0.3–0.8 px per frame.

## Update (2026-12-25, user request): hint line
- The line under the name now reads "Carpe diem" in every case, replacing "Move or tap to play with the nodes." (and "Welcome." under reduced motion). It still describes the dialog for screen readers (`aria-describedby`).

## Update (2026-12-30, drafting redesign): opt-in
This replaces "Shown once per visit" and the skip rules above. See the drafting redesign spec, section 7.10.
- **The intro no longer opens on a first visit.** It opens only with `?intro=1`, and the footer has a "Play the intro" link to it.
- **The `sessionStorage` flag is gone** (`markIntroSeen` and the `portfolio:intro-seen` key were removed). `shouldShowIntro(search, reduced)` is true only for `?intro=1` without reduced motion, and the check is tested in `web/test/intro.test.ts`.
- **Reduced motion now skips it entirely**, including with `?intro=1` (the still-frame variant is removed).
- **Colours come from the theme tokens:** nodes `--ink-muted`, links `--rule`, ripples `--pencil`, read when the intro opens.
