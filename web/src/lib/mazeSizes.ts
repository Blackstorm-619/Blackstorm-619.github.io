// Live demo grid sizes (spec 7.5). Shared by the component and scripts/make-first-maze.ts.

/** Odd sizes suit the maze generator. Portrait is used below 480px, so cells stay >= 12px at 390px. */
export const MAZE_SIZES = {
  landscape: { width: 31, height: 19 },
  portrait: { width: 21, height: 27 },
} as const

export type Orientation = keyof typeof MAZE_SIZES

/** Fraction of internal walls opened, so the algorithms find different routes. */
export const MAZE_LOOPS = 0.1

/** Seed of the pre-rendered first frame (public/wasm/first-maze.json). */
export const FIRST_MAZE_SEED = 7
