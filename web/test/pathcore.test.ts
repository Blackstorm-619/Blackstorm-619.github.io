import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadPathcore, type Algorithm, type Maze } from '../src/lib/pathcore.ts'

const moduleUrl = new URL('../public/wasm/pathcore.mjs', import.meta.url).href
const algorithms: Algorithm[] = ['dijkstra', 'astar', 'bfs', 'dfs']

const isWall = (maze: Maze, x: number, y: number) => maze.walls[y * maze.width + x] === 1

test('generate builds a 31x19 maze with open start and end cells', async () => {
  const core = await loadPathcore(moduleUrl)
  const maze = core.generate(31, 19, 7, 0.1)
  assert.equal(maze.width, 31)
  assert.equal(maze.height, 19)
  assert.equal(maze.walls.length, 589)
  assert.equal(isWall(maze, maze.start.x, maze.start.y), false)
  assert.equal(isWall(maze, maze.end.x, maze.end.y), false)
})

test('every algorithm finds a connected path from start to end over open cells', async () => {
  const core = await loadPathcore(moduleUrl)
  const maze = core.generate(31, 19, 7, 0.1)
  const lengths = new Map<Algorithm, number>()
  for (const algorithm of algorithms) {
    const result = core.solve(algorithm)
    assert.equal(result.found, true, algorithm)
    assert.ok(result.visited.length > 0, algorithm)
    assert.ok(result.elapsedMs >= 0, algorithm)
    const { path } = result
    assert.deepEqual([path[0], path[1]], [maze.start.x, maze.start.y], algorithm)
    assert.deepEqual([path.at(-2), path.at(-1)], [maze.end.x, maze.end.y], algorithm)
    for (let i = 2; i < path.length; i += 2) {
      const step = Math.abs(path[i] - path[i - 2]) + Math.abs(path[i + 1] - path[i - 1])
      assert.equal(step, 1, `${algorithm} step ${i / 2}`)
      assert.equal(isWall(maze, path[i], path[i + 1]), false, `${algorithm} step ${i / 2}`)
    }
    lengths.set(algorithm, path.length / 2)
  }
  assert.equal(lengths.get('astar'), lengths.get('dijkstra'))
  assert.equal(lengths.get('bfs'), lengths.get('dijkstra'))
  assert.ok(lengths.get('dijkstra')! <= lengths.get('dfs')!)
})

test('results are copies, not views of WebAssembly memory', async () => {
  const core = await loadPathcore(moduleUrl)
  const maze = core.generate(31, 19, 7, 0.1)
  const first = core.solve('bfs')
  const path = Array.from(first.path)
  core.generate(21, 27, 99, 0)
  core.solve('dfs')
  assert.deepEqual(Array.from(first.path), path)
  assert.equal(maze.walls.length, 589)
})

test('setWall edits open cells and refuses start, end and out-of-bounds cells', async () => {
  const core = await loadPathcore(moduleUrl)
  const maze = core.generate(31, 19, 7, 0.1)
  assert.equal(core.setWall(maze.start.x, maze.start.y, true), null)
  assert.equal(core.setWall(maze.end.x, maze.end.y, true), null)
  assert.equal(core.setWall(-1, 0, true), null)
  assert.equal(core.setWall(31, 0, true), null)
  const open = maze.walls.findIndex((w, i) => w === 0 && i !== 0 && i !== maze.end.y * 31 + maze.end.x)
  const edited = core.setWall(open % 31, Math.floor(open / 31), true)
  assert.ok(edited)
  assert.equal(edited.walls[open], 1)
  assert.equal(maze.walls[open], 0)
  assert.equal(core.setWall(open % 31, Math.floor(open / 31), true), null) // unchanged
})

test('sizes outside 3-99 throw a RangeError', async () => {
  const core = await loadPathcore(moduleUrl)
  assert.throws(() => core.generate(2, 2, 1, 0), RangeError)
  assert.throws(() => core.generate(100, 5, 1, 0), RangeError)
})

test('loadPathcore caches the instance per URL', async () => {
  assert.equal(await loadPathcore(moduleUrl), await loadPathcore(moduleUrl))
})
