// Typed wrapper over the pathcore WebAssembly module (public/wasm/pathcore.mjs, decisions/0028).
// No import.meta.env or DOM: node:test and scripts/make-first-maze.ts import this.

export type Algorithm = 'dijkstra' | 'astar' | 'bfs' | 'dfs'

export interface Point {
  x: number
  y: number
}

export interface Maze {
  width: number
  height: number
  /** Row-major, 1 = wall. */
  walls: Uint8Array
  start: Point
  end: Point
}

export interface SolveResult {
  found: boolean
  /** Cells in the order they were expanded, as x,y pairs. */
  visited: Int32Array
  /** Start-to-end path as x,y pairs (both inclusive); empty if not found. */
  path: Int32Array
  elapsedMs: number
}

export interface Pathcore {
  /** Throws RangeError unless width and height are 3-99. */
  generate(width: number, height: number, seed: number, loops: number): Maze
  /** The edited maze, or null if nothing changed (out of bounds, start, end, or already so). */
  setWall(x: number, y: number, wall: boolean): Maze | null
  solve(algorithm: Algorithm): SolveResult
}

export const MIN_SIZE = 3
export const MAX_SIZE = 99

const ALGORITHM_IDS: Record<Algorithm, number> = { dijkstra: 0, astar: 1, bfs: 2, dfs: 3 }

/** The parts of the Emscripten module the wrapper uses (C exports and heap views). */
interface PathcoreModule {
  HEAPU8: Uint8Array
  HEAP32: Int32Array
  _pf_generate(w: number, h: number, seed: number, loops: number): number
  _pf_set_wall(x: number, y: number, wall: number): number
  _pf_width(): number
  _pf_height(): number
  _pf_walls_ptr(): number
  _pf_start_x(): number
  _pf_start_y(): number
  _pf_end_x(): number
  _pf_end_y(): number
  _pf_solve(algorithm: number): number
  _pf_visited_ptr(): number
  _pf_path_ptr(): number
  _pf_visited_len(): number
  _pf_path_len(): number
  _pf_elapsed_ms(): number
}

function wrap(m: PathcoreModule): Pathcore {
  // Copies (slice), never views: the heap can be replaced when memory grows.
  const readMaze = (): Maze => {
    const width = m._pf_width()
    const height = m._pf_height()
    const ptr = m._pf_walls_ptr()
    return {
      width,
      height,
      walls: m.HEAPU8.slice(ptr, ptr + width * height),
      start: { x: m._pf_start_x(), y: m._pf_start_y() },
      end: { x: m._pf_end_x(), y: m._pf_end_y() },
    }
  }
  const readPoints = (ptr: number, count: number) => m.HEAP32.slice(ptr >> 2, (ptr >> 2) + count * 2)

  return {
    generate(width, height, seed, loops) {
      for (const size of [width, height]) {
        if (!Number.isInteger(size) || size < MIN_SIZE || size > MAX_SIZE) {
          throw new RangeError(`Maze width and height must be whole numbers from ${MIN_SIZE} to ${MAX_SIZE}`)
        }
      }
      if (!m._pf_generate(width, height, seed >>> 0, Math.min(1, Math.max(0, loops)))) {
        throw new RangeError('pathcore rejected the maze size')
      }
      return readMaze()
    },
    setWall(x, y, wall) {
      if (!Number.isInteger(x) || !Number.isInteger(y)) return null
      return m._pf_set_wall(x, y, wall ? 1 : 0) ? readMaze() : null
    },
    solve(algorithm) {
      const found = m._pf_solve(ALGORITHM_IDS[algorithm]) === 1
      return {
        found,
        visited: readPoints(m._pf_visited_ptr(), m._pf_visited_len()),
        path: readPoints(m._pf_path_ptr(), m._pf_path_len()),
        elapsedMs: m._pf_elapsed_ms(),
      }
    },
  }
}

const cache = new Map<string, Promise<Pathcore>>()

/**
 * Loads the module at `moduleUrl` once per URL. A failed load is not cached, so a later call
 * can try again.
 */
export function loadPathcore(moduleUrl: string): Promise<Pathcore> {
  let pending = cache.get(moduleUrl)
  if (!pending) {
    pending = import(/* @vite-ignore */ moduleUrl)
      .then((mod: { default: () => Promise<PathcoreModule> }) => mod.default())
      .then(wrap)
    pending.catch(() => cache.delete(moduleUrl))
    cache.set(moduleUrl, pending)
  }
  return pending
}
