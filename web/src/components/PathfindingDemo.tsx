import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.ts'
import { useTheme } from '../hooks/useTheme.ts'
import { getFirstMaze, getProjectInfo, sitePath } from '../lib/api.ts'
import { drawMaze, type MazeColors } from '../lib/mazeCanvas.ts'
import { MAZE_LOOPS, MAZE_SIZES, type Orientation } from '../lib/mazeSizes.ts'
import { loadPathcore, type Algorithm, type Maze, type Pathcore, type SolveResult } from '../lib/pathcore.ts'
import { projectLink } from '../lib/projectLinks.ts'
import styles from './PathfindingDemo.module.css'

const ALGORITHMS: { value: Algorithm; label: string }[] = [
  { value: 'dijkstra', label: 'Dijkstra' },
  { value: 'astar', label: 'A*' },
  { value: 'bfs', label: 'BFS' },
  { value: 'dfs', label: 'DFS' },
]
const labelOf = (algorithm: Algorithm) => ALGORITHMS.find((a) => a.value === algorithm)!.label

/** Visited cells fill in over this long, then the path appears (spec 7.5). */
const PLAYBACK_MS = 1200
/** If the module hasn't loaded by then, show the recording instead (decisions/0028). */
const LOAD_TIMEOUT_MS = 10_000
/** How long the section must stay within one viewport before the module loads. */
const NEAR_DWELL_MS = 250

const PORTRAIT_QUERY = '(width < 480px)'
const subscribeOrientation = (onChange: () => void) => {
  const query = matchMedia(PORTRAIT_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
const getOrientation = (): Orientation => (matchMedia(PORTRAIT_QUERY).matches ? 'portrait' : 'landscape')

const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]

const readColors = (): MazeColors => {
  const style = getComputedStyle(document.documentElement)
  const token = (name: string) => style.getPropertyValue(name).trim()
  return {
    wall: token('--ink'),
    visited: token('--ink-muted'),
    path: token('--pencil'),
    start: token('--ink'),
    end: token('--pencil'),
  }
}

interface Shown {
  algorithm: Algorithm
  result: SolveResult
}

const pathSteps = (result: SolveResult) => Math.max(0, result.path.length / 2 - 1)

/**
 * "Try the pathfinding core" (spec 7.5): Pathfinding Visualizer's C++ core (pathcore) compiled to
 * WebAssembly. The first frame is pre-rendered; the module loads when the section nears the viewport
 * or a control gets focus. If it can't load, the project's demo recording plays instead.
 */
export function PathfindingDemo() {
  const project = getProjectInfo('pathfinding-visualizer')
  const recording = project.caseStudy?.demo
  const poster = project.caseStudy?.preview
  const { mode } = useTheme()
  const reduced = usePrefersReducedMotion()
  const orientation = useSyncExternalStore(subscribeOrientation, getOrientation, () => 'landscape' as Orientation)

  // Set when the module can't load (or takes too long): the recording replaces the live demo.
  const [failed, setFailed] = useState(false)
  const [algorithm, setAlgorithm] = useState<Algorithm>('dijkstra')
  const [maze, setMaze] = useState<Maze>(() => getFirstMaze(orientation))
  // The result in the stats and the canvas label: set when a playback ends (or at once).
  const [shown, setShown] = useState<Shown | null>(null)

  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const coreRef = useRef<Pathcore | null>(null)
  const frameRef = useRef(0)
  const colorsRef = useRef<MazeColors | null>(null)
  // What the canvas shows now, so a resize or theme change can redraw it.
  const viewRef = useRef<{ maze: Maze; progress?: Parameters<typeof drawMaze>[4] }>({ maze })
  const loadStartedRef = useRef(false)
  const pendingRunRef = useRef(false)
  const dragRef = useRef<{ wall: boolean; last: number } | null>(null)
  const orientationRef = useRef(orientation)

  const draw = useCallback((next: typeof viewRef.current) => {
    viewRef.current = next
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || canvas.width === 0) return
    colorsRef.current ??= readColors()
    drawMaze(ctx, next.maze, canvas.width / next.maze.width, colorsRef.current, next.progress)
  }, [])

  const cancelPlayback = () => {
    cancelAnimationFrame(frameRef.current)
    frameRef.current = 0
  }

  const showFinal = (m: Maze, algo: Algorithm, result: SolveResult) => {
    draw({ maze: m, progress: { visited: result.visited, count: Infinity, path: result.path } })
    setShown({ algorithm: algo, result })
  }

  /** Solve and play the search back over about 1.2s; a second call restarts it. */
  const run = (core: Pathcore, m: Maze, algo: Algorithm) => {
    cancelPlayback()
    const result = core.solve(algo)
    if (reduced) {
      showFinal(m, algo, result)
      return
    }
    setShown(null)
    const total = result.visited.length / 2
    const startedAt = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - startedAt) / PLAYBACK_MS)
      if (t < 1) {
        draw({ maze: m, progress: { visited: result.visited, count: Math.ceil(total * t), path: null } })
        frameRef.current = requestAnimationFrame(step)
      } else {
        frameRef.current = 0
        showFinal(m, algo, result)
      }
    }
    frameRef.current = requestAnimationFrame(step)
  }

  /** Re-solve at once after an edit or algorithm change, if a result is shown or playing. */
  const resolve = (core: Pathcore, m: Maze, algo: Algorithm) => {
    if (!shown && !frameRef.current) {
      draw({ maze: m })
      return
    }
    cancelPlayback()
    showFinal(m, algo, core.solve(algo))
  }

  const freshMaze = (core: Pathcore, which: Orientation, seed: number) => {
    cancelPlayback()
    const { width, height } = MAZE_SIZES[which]
    const next = core.generate(width, height, seed, MAZE_LOOPS)
    setMaze(next)
    setShown(null)
    draw({ maze: next })
    return next
  }

  const load = () => {
    if (loadStartedRef.current) return
    loadStartedRef.current = true
    let settled = false
    const timer = setTimeout(() => {
      if (!settled) setFailed(true)
    }, LOAD_TIMEOUT_MS)
    loadPathcore(sitePath('/wasm/pathcore.mjs'))
      .then((core) => {
        settled = true
        clearTimeout(timer)
        if (coreRef.current) return
        coreRef.current = core
        // Put the module on the same maze as the first frame (same seed), so it continues seamlessly.
        const first = getFirstMaze(orientationRef.current)
        const m = freshMaze(core, orientationRef.current, first.seed)
        if (pendingRunRef.current) {
          pendingRunRef.current = false
          latest.current.run(core, m, latest.current.algorithm)
        }
      })
      .catch((err: unknown) => {
        settled = true
        clearTimeout(timer)
        console.warn('The live pathfinding demo could not load:', err)
        setFailed(true)
      })
  }

  /** Crossing 480px: stop the playback and switch to a new maze of the other size. */
  const switchOrientation = (next: Orientation) => {
    if (orientationRef.current === next) return
    orientationRef.current = next
    const core = coreRef.current
    if (core) {
      freshMaze(core, next, randomSeed())
    } else {
      cancelPlayback()
      const first = getFirstMaze(next)
      setMaze(first)
      draw({ maze: first })
    }
  }

  // This render's values, for callbacks that outlive it (load's promise, observers, effects).
  const latest = useRef({ algorithm, load, run, switchOrientation })
  useLayoutEffect(() => {
    latest.current = { algorithm, load, run, switchOrientation }
  })

  // Load when the section comes within one viewport.
  useEffect(() => {
    const section = sectionRef.current
    if (!section || !('IntersectionObserver' in window)) return
    // The section must stay in range for NEAR_DWELL_MS: while the project list is still loading, the
    // page is short and the section briefly sits near the top, which shouldn't count.
    let timer = 0
    const observer = new IntersectionObserver(
      (entries) => {
        clearTimeout(timer)
        if (entries.at(-1)?.isIntersecting) {
          timer = window.setTimeout(() => {
            observer.disconnect()
            latest.current.load()
          }, NEAR_DWELL_MS)
        }
      },
      { rootMargin: '100%' },
    )
    observer.observe(section)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [])

  // Size the canvas to its box at device-pixel sharpness, and redraw.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      const width = Math.round(canvas.clientWidth * dpr)
      const height = Math.round(canvas.clientHeight * dpr)
      if (canvas.width === width && canvas.height === height) return
      canvas.width = width
      canvas.height = height
      draw(viewRef.current)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    return () => observer.disconnect()
  }, [draw])

  // Theme change: re-read the tokens and redraw at once (a running playback uses them next frame).
  useEffect(() => {
    colorsRef.current = readColors()
    draw(viewRef.current)
  }, [mode, draw])

  useEffect(() => latest.current.switchOrientation(orientation), [orientation])

  // No frames left running after unmount.
  useEffect(() => () => cancelAnimationFrame(frameRef.current), [])

  const onRun = () => {
    const core = coreRef.current
    if (core) run(core, maze, algorithm)
    else {
      pendingRunRef.current = true
      load()
    }
  }

  const onNewMaze = () => {
    const core = coreRef.current
    if (core) freshMaze(core, orientationRef.current, randomSeed())
    else load()
  }

  const onAlgorithm = (next: Algorithm) => {
    setAlgorithm(next)
    const core = coreRef.current
    if (core) resolve(core, maze, next)
  }

  const cellAt = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * maze.width)
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * maze.height)
    return x >= 0 && y >= 0 && x < maze.width && y < maze.height ? { x, y } : null
  }

  const paint = (core: Pathcore, x: number, y: number, wall: boolean) => {
    const edited = core.setWall(x, y, wall)
    if (!edited) return
    setMaze(edited)
    resolve(core, edited, algorithm)
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const core = coreRef.current
    if (!core) {
      load()
      return
    }
    if (e.button !== 0) return
    const at = cellAt(e)
    if (!at) return
    e.currentTarget.setPointerCapture(e.pointerId)
    // The first cell decides: drawing over open cells adds walls, over walls removes them.
    const wall = maze.walls[at.y * maze.width + at.x] !== 1
    dragRef.current = { wall, last: at.y * maze.width + at.x }
    paint(core, at.x, at.y, wall)
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current
    const core = coreRef.current
    if (!drag || !core) return
    const at = cellAt(e)
    if (!at || at.y * maze.width + at.x === drag.last) return
    drag.last = at.y * maze.width + at.x
    paint(core, at.x, at.y, drag.wall)
  }

  const endDrag = () => {
    dragRef.current = null
  }

  const label = shown
    ? shown.result.found
      ? `${labelOf(shown.algorithm)} found a path of ${pathSteps(shown.result)} steps after visiting ${shown.result.visited.length / 2} cells`
      : `${labelOf(shown.algorithm)} found no path after visiting ${shown.result.visited.length / 2} cells`
    : `Maze of ${maze.width} by ${maze.height} cells`

  const openProject = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    window.location.hash = project.slug
  }
  const projectHref = projectLink(window.location.origin, import.meta.env.BASE_URL, project.slug)

  return (
    <section id="try" ref={sectionRef} className="container section" aria-labelledby="try-title">
      <h2 id="try-title">Try the pathfinding core</h2>
      <p className={`prose ${styles.intro}`}>
        Pathfinding Visualizer's C++ core, compiled to WebAssembly and running in your browser.
      </p>
      <div className={styles.panel} onFocus={load}>
        {failed ? (
          <div className={styles.fallback}>
            <p className={styles.fallbackText}>The live demo couldn't load in this browser. Here's a recording instead.</p>
            {recording && (
              <video
                className={styles.video}
                src={recording.src}
                poster={poster?.src}
                aria-label={recording.alt}
                muted
                controls
                playsInline
                autoPlay={!reduced}
              />
            )}
          </div>
        ) : (
          <>
            <div className={styles.controls}>
              <div role="radiogroup" aria-label="Algorithm" className={styles.group}>
                {ALGORITHMS.map((option) => (
                  <label key={option.value} className={styles.option}>
                    <input
                      type="radio"
                      name="pathfinding-algorithm"
                      value={option.value}
                      checked={algorithm === option.value}
                      onChange={() => onAlgorithm(option.value)}
                      className={styles.input}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
              <div className={styles.actions}>
                <button type="button" className={`button button-primary ${styles.action}`} onClick={onRun}>
                  Run
                </button>
                <button type="button" className={`button button-secondary ${styles.action}`} onClick={onNewMaze}>
                  New maze
                </button>
              </div>
            </div>
            <p id="try-walls-note" className="sr-only">
              Wall drawing is pointer-only.
            </p>
            <canvas
              ref={canvasRef}
              className={styles.canvas}
              style={{ aspectRatio: `${maze.width} / ${maze.height}` }}
              role="img"
              aria-label={label}
              aria-describedby="try-walls-note"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onLostPointerCapture={endDrag}
            />
          </>
        )}
        <div className={styles.footer}>
          <p className={styles.stats} aria-live="polite">
            {!failed && shown && (shown.result.found ? (
              <>
                <span>Visited {shown.result.visited.length / 2}</span>
                <span>Path {pathSteps(shown.result)}</span>
                <span>{shown.result.elapsedMs.toFixed(2)} ms</span>
              </>
            ) : (
              'No path'
            ))}
          </p>
          <a href={projectHref} className={styles.open} onClick={openProject}>
            Open the full project
          </a>
        </div>
      </div>
    </section>
  )
}
