// Writes public/wasm/first-maze.json: the live demo's first frame for both orientations, made by the
// real pathcore module (decisions/0028). The page draws it at once, before the WASM loads, and the
// loaded module regenerates the same maze from the same seed. Run by hand from web/ after
// scripts/build-wasm.sh: node scripts/make-first-maze.ts
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadPathcore } from '../src/lib/pathcore.ts'
import { FIRST_MAZE_SEED, MAZE_LOOPS, MAZE_SIZES } from '../src/lib/mazeSizes.ts'

const core = await loadPathcore(new URL('../public/wasm/pathcore.mjs', import.meta.url).href)

const frame = (orientation: keyof typeof MAZE_SIZES) => {
  const { width, height } = MAZE_SIZES[orientation]
  const maze = core.generate(width, height, FIRST_MAZE_SEED, MAZE_LOOPS)
  return { width, height, seed: FIRST_MAZE_SEED, walls: Array.from(maze.walls), start: maze.start, end: maze.end }
}

const out = new URL('../public/wasm/first-maze.json', import.meta.url)
const json = JSON.stringify({ landscape: frame('landscape'), portrait: frame('portrait') })
writeFileSync(out, json + '\n')
console.log(`Wrote ${fileURLToPath(out)} (${json.length + 1} bytes)`)
