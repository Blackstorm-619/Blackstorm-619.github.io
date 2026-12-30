# 0030: Remove the live pathcore demo

- Date: 2026-12-30
- Status: Accepted
- Supersedes: [0028](0028-live-pathcore-demo.md)

## Context
The owner reviewed the `drafting-redesign` branch and decided the live maze demo ("Try the
pathfinding core", decision 0028) isn't required on the site.

## Decision
Remove the live WebAssembly demo entirely: the section, its component and styles, the pathcore
loader and maze helpers, the committed `public/wasm/` files, the bindings source
(`web/wasm/pathcore_bindings.cpp`) and the scripts that built them (`scripts/build-wasm.sh`,
`scripts/make-first-maze.ts`), plus their test.

## Consequences
- Pathfinding Visualizer stays a normal project row with its drawer, demo video, architecture
  diagram and PDF sheet, like the other projects.
- The WebAssembly build pipeline is gone, and with it the need for Docker to rebuild the site's
  assets. The page loads no `.wasm`.
- Web tests go from 32 to 26 (the pathcore and maze-size tests were removed).
- The name `pathcore` stays in the Pathfinding Visualizer's case study and diagram: it's the real
  library in that repo.
