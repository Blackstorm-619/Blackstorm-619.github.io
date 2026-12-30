// Draws a pathcore maze on a canvas (spec 7.5). Pure drawing: colours and sizes come from the caller.
import type { Maze } from './pathcore.ts'

export interface MazeColors {
  wall: string
  /** Drawn at 25% alpha. */
  visited: string
  path: string
  start: string
  end: string
}

const VISITED_ALPHA = 0.25

/**
 * Draws `maze` with `cell` canvas pixels per cell (fractional is fine: edges are rounded to whole
 * pixels so neighbouring cells meet without seams). With `progress`, the first `count` visited cells
 * are shaded, then the path (if given) is drawn over them. Open cells are left transparent, so the
 * canvas's CSS background shows through.
 */
export function drawMaze(
  ctx: CanvasRenderingContext2D,
  maze: Maze,
  cell: number,
  colors: MazeColors,
  progress?: { visited: Int32Array; count: number; path: Int32Array | null },
): void {
  const fillCell = (x: number, y: number) => {
    const left = Math.round(x * cell)
    const top = Math.round(y * cell)
    ctx.fillRect(left, top, Math.round((x + 1) * cell) - left, Math.round((y + 1) * cell) - top)
  }

  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)

  if (progress) {
    ctx.globalAlpha = VISITED_ALPHA
    ctx.fillStyle = colors.visited
    const count = Math.min(progress.count, progress.visited.length / 2)
    for (let i = 0; i < count; i++) fillCell(progress.visited[i * 2], progress.visited[i * 2 + 1])
    ctx.globalAlpha = 1
  }

  ctx.fillStyle = colors.wall
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (maze.walls[y * maze.width + x] === 1) fillCell(x, y)
    }
  }

  const centre = (v: number) => (v + 0.5) * cell
  const path = progress?.path
  if (path && path.length >= 4) {
    ctx.strokeStyle = colors.path
    ctx.lineWidth = Math.max(2, cell * 0.36)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(centre(path[0]), centre(path[1]))
    for (let i = 2; i < path.length; i += 2) ctx.lineTo(centre(path[i]), centre(path[i + 1]))
    ctx.stroke()
  }

  // Start: a filled square. End: a ring.
  const inset = cell * 0.18
  ctx.fillStyle = colors.start
  ctx.fillRect(maze.start.x * cell + inset, maze.start.y * cell + inset, cell - inset * 2, cell - inset * 2)
  ctx.strokeStyle = colors.end
  ctx.lineWidth = Math.max(2, cell * 0.16)
  ctx.beginPath()
  ctx.arc(centre(maze.end.x), centre(maze.end.y), cell * 0.32, 0, Math.PI * 2)
  ctx.stroke()
}
