# 0028: Live pathcore demo in WebAssembly

- Date: 2026-12-30
- Status: Superseded by [0030](0030-remove-live-demo.md)

## Context
The drafting redesign (spec 7.5 and 8) adds a "Try the pathfinding core" section after Projects: the
Pathfinding Visualizer's own C++ core (`pathcore`) running in the browser, not a JavaScript copy.

## Decision
- **Bindings.** `web/wasm/pathcore_bindings.cpp` is a thin `extern "C"` layer (`pf_generate`,
  `pf_set_wall`, `pf_solve`, pointers and lengths for walls, visited cells and path, `pf_elapsed_ms`).
  It keeps one module-level `Grid` and checks every argument first (sizes 3–99, cells in bounds,
  algorithm 0–3), so pathcore's own checks never throw in the default no-exceptions build.
  `Grid::load/save` and other stream code are not bound.
- **Hand build, committed output.** `web/scripts/build-wasm.sh` clones
  `Blackstorm-619/pathfinding-visualizer` at a pinned commit (`b899f1b…`) and compiles the
  unmodified `core/src/*.cpp` plus the bindings with `emscripten/emsdk:7.0.5` in Docker
  (`-O3 -sMODULARIZE -sEXPORT_ES6 -sALLOW_MEMORY_GROWTH -sFILESYSTEM=0`). It writes
  `web/public/wasm/pathcore.mjs`, `pathcore.wasm` and `SOURCE.txt` (repo, SHA, toolchain, date,
  sizes). CI never needs Docker or Emscripten. `-sFILESYSTEM=0` linked fine, so no fallback was needed.
- **`ENVIRONMENT=web,node`**, not the spec's `web`: the same module runs in `node:test`
  (`web/test/pathcore.test.ts`) and in `scripts/make-first-maze.ts`. Measured cost: the loader is
  7,913 bytes instead of 6,907 (about 1 KB); the `.wasm` (28,187 bytes) is the same. Total 36,100
  bytes uncompressed, well under the 150 KB target.
- **Typed wrapper.** `web/src/lib/pathcore.ts` (no DOM, no `import.meta.env`) imports the loader
  with `/* @vite-ignore */`, caches the instance per URL (a failed load isn't cached), throws
  `RangeError` for sizes outside 3–99, and returns copies of the WASM heap, never live views.
- **First frame.** `scripts/make-first-maze.ts` writes `public/wasm/first-maze.json` (31×19 and
  21×27, seed 7, loops 0.1; 2.5 KB) with the real module. `api.ts` bundles it, so the maze is drawn
  at once; the canvas box has `aspect-ratio: width / height`, so nothing shifts. Once loaded, the
  module regenerates the same maze from the same seed.
- **Lazy load.** The module is fetched when the section stays within one viewport
  (IntersectionObserver, `rootMargin: 100%`) for 250 ms, or when a control gets focus or the canvas
  is pressed. The 250 ms dwell exists because the page is short while the project list is loading,
  and the section briefly sits near the top.
- **Fallback.** If the import rejects, or hasn't finished after 10 s, the panel shows "The live demo
  couldn't load in this browser. Here's a recording instead." and the project's demo video
  (from the config through `getProjectInfo()`, so `sitePath()` applies). A load that finishes after
  the timeout doesn't switch back.

## Alternatives rejected
- **Building the WASM in CI on every deploy:** a cross-repo dependency and a heavy toolchain.
- **Re-implementing the searches in JavaScript:** it would no longer be the owner's code.
- **A pre-rendered PNG/WebP first frame:** a JSON grid is smaller, sharp at any size and redraws in
  either theme.

## Consequences
- Changes to pathcore reach the site only when someone bumps `PATHCORE_SHA` and re-runs the build
  script, then `node scripts/make-first-maze.ts`.
- `public/wasm/pathcore.mjs` is generated; oxlint ignores it.
