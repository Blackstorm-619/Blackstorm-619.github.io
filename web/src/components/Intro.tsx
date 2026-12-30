import { useEffect, useRef } from 'react'
import { duration, easing, prefersReducedMotion } from '../lib/motion.ts'
import styles from './Intro.module.css'

// Interactive intro (decisions/0019): cyan nodes on a canvas that drift away from the pointer.
// Taps and clicks anywhere send a ripple (rapid taps escalate it); only the Enter button or the
// Enter/Escape keys close it.

// --- Simulation tuning ------------------------------------------------------------------------
const AREA_PER_NODE = 16_000 // px² of screen per node
const MIN_NODES = 24
const MAX_NODES = 90
const LINK_DISTANCE = 120
const POINTER_RADIUS = 140 // nodes inside this are pushed away from the cursor or finger
const POINTER_FORCE = 0.33 // per 60 Hz frame at the centre, fading to 0 at POINTER_RADIUS
const DAMPING = 0.989 // per 60 Hz frame; closer to 1 = less friction, nodes glide further
const MIN_SPEED = 0.2 // idle drift: nodes never slow below this
const IDLE_SPEED_MIN = 0.3 // starting drift speed range
const IDLE_SPEED_MAX = 0.8
const MAX_SPEED = 15 // px per frame; caps pushes and combo taps
const RIPPLE_RADIUS = 220
const RIPPLE_FORCE = 6.5 // single tap
// Rapid taps or clicks anywhere escalate the ripple: combo 1 (single tap) up to RIPPLE_COMBO_MAX.
const RIPPLE_COMBO_WINDOW_MS = 500 // next tap within this keeps the combo going; later resets it to 1
const RIPPLE_COMBO_MAX = 5
const RIPPLE_COMBO_FORCE_STEP = 0.35 // +35% force per combo step (×2.4 at combo 5)
const RIPPLE_COMBO_RADIUS_STEP = 0.2 // +20% radius per combo step (×1.8 at combo 5)

interface Node {
  x: number
  y: number
  vx: number
  vy: number
  r: number
}

interface Ripple {
  x: number
  y: number
  age: number // 0 to 1
  radius: number // final radius
  combo: number // 1 to RIPPLE_COMBO_MAX
}

function runSimulation(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}
  // Colours come from the theme tokens, read once when the intro opens (spec 7.10).
  const tokens = getComputedStyle(document.documentElement)
  const token = (name: string, fallback: string) => tokens.getPropertyValue(name).trim() || fallback
  const nodeColour = token('--ink-muted', '#4a5a6e')
  const linkColour = token('--rule', '#c5cfda')
  const rippleColour = token('--pencil', '#b3261e')
  // Reduced motion (only reachable with ?intro=1): one still frame, no animation loop.
  const still = prefersReducedMotion()

  let width = 0
  let height = 0
  let nodes: Node[] = []
  const ripples: Ripple[] = []
  const pointer = { x: 0, y: 0, active: false }
  let lastRippleTime = -Infinity
  let rippleCombo = 0

  const randomNode = (): Node => {
    const angle = Math.random() * Math.PI * 2
    const speed = IDLE_SPEED_MIN + Math.random() * (IDLE_SPEED_MAX - IDLE_SPEED_MIN)
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 1.5 + Math.random() * 2,
    }
  }

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const count = Math.max(MIN_NODES, Math.min(MAX_NODES, Math.round((width * height) / AREA_PER_NODE)))
    if (nodes.length > count) nodes = nodes.slice(0, count)
    while (nodes.length < count) nodes.push(randomNode())
    for (const node of nodes) {
      node.x = Math.min(node.x, width)
      node.y = Math.min(node.y, height)
    }
    if (still) draw()
  }

  const step = (dt: number) => {
    const damping = DAMPING ** dt
    for (const node of nodes) {
      if (pointer.active) {
        const dx = node.x - pointer.x
        const dy = node.y - pointer.y
        const dist = Math.hypot(dx, dy)
        if (dist > 0 && dist < POINTER_RADIUS) {
          const push = (1 - dist / POINTER_RADIUS) * POINTER_FORCE * dt
          node.vx += (dx / dist) * push
          node.vy += (dy / dist) * push
        }
      }
      node.vx *= damping
      node.vy *= damping
      const speed = Math.hypot(node.vx, node.vy)
      if (speed < MIN_SPEED) {
        const angle = speed > 0 ? Math.atan2(node.vy, node.vx) : Math.random() * Math.PI * 2
        node.vx = Math.cos(angle) * MIN_SPEED
        node.vy = Math.sin(angle) * MIN_SPEED
      } else if (speed > MAX_SPEED) {
        node.vx *= MAX_SPEED / speed
        node.vy *= MAX_SPEED / speed
      }
      node.x += node.vx * dt
      node.y += node.vy * dt
      // Bounce off the edges.
      if (node.x < 0 || node.x > width) {
        node.vx *= -1
        node.x = Math.max(0, Math.min(width, node.x))
      }
      if (node.y < 0 || node.y > height) {
        node.vy *= -1
        node.y = Math.max(0, Math.min(height, node.y))
      }
    }
    for (const ripple of ripples) ripple.age += 0.022 * dt
    while (ripples.length && ripples[0].age >= 1) ripples.shift()
  }

  const draw = () => {
    ctx.clearRect(0, 0, width, height)
    ctx.strokeStyle = linkColour
    ctx.fillStyle = nodeColour
    ctx.lineWidth = 1
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i]
        const b = nodes[j]
        const dist = Math.hypot(a.x - b.x, a.y - b.y)
        if (dist < LINK_DISTANCE) {
          ctx.globalAlpha = 1 - dist / LINK_DISTANCE
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
        }
      }
    }
    ctx.globalAlpha = 0.85
    ctx.fillStyle = nodeColour
    for (const node of nodes) {
      ctx.beginPath()
      ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.strokeStyle = rippleColour
    for (const ripple of ripples) {
      // Higher combos: brighter, thicker, and extra inner rings (one at combo 3, two at combo 5).
      const level = ripple.combo - 1
      const alpha = (1 - ripple.age) * Math.min(0.5 + level * 0.08, 0.85)
      const radius = ripple.age * ripple.radius
      ctx.lineWidth = 1 + level * 0.5
      ctx.globalAlpha = alpha
      ctx.beginPath()
      ctx.arc(ripple.x, ripple.y, radius, 0, Math.PI * 2)
      ctx.stroke()
      const innerRings = Math.floor(level / 2)
      for (let i = 1; i <= innerRings; i++) {
        ctx.lineWidth = 1
        ctx.globalAlpha = alpha * 0.45
        ctx.beginPath()
        ctx.arc(ripple.x, ripple.y, radius * (1 - i * 0.25), 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    ctx.lineWidth = 1
    ctx.globalAlpha = 1
  }

  // --- Animation loop: paused while the tab is hidden ---------------------------------------
  let frame = 0
  let last = 0
  const tick = (now: number) => {
    const dt = last ? Math.min((now - last) / (1000 / 60), 3) : 1 // 1 = one 60 Hz frame
    last = now
    step(dt)
    draw()
    frame = requestAnimationFrame(tick)
  }
  const start = () => {
    if (frame || still) return
    last = 0
    frame = requestAnimationFrame(tick)
  }
  const stop = () => {
    cancelAnimationFrame(frame)
    frame = 0
  }
  const onVisibility = () => (document.hidden ? stop() : start())

  // --- Pointer: hover (or a moving finger) pushes; a tap or click anywhere sends a ripple ------
  // The canvas fills the viewport from 0,0 (fixed overlay), so viewport coordinates are canvas coordinates.
  const onPointerMove = (event: PointerEvent) => {
    pointer.x = event.clientX
    pointer.y = event.clientY
    pointer.active = true
  }
  const onPointerDown = (event: PointerEvent) => {
    const x = event.clientX
    const y = event.clientY
    const now = event.timeStamp
    rippleCombo = now - lastRippleTime <= RIPPLE_COMBO_WINDOW_MS ? Math.min(rippleCombo + 1, RIPPLE_COMBO_MAX) : 1
    lastRippleTime = now
    const level = rippleCombo - 1
    const radius = RIPPLE_RADIUS * (1 + level * RIPPLE_COMBO_RADIUS_STEP)
    const force = RIPPLE_FORCE * (1 + level * RIPPLE_COMBO_FORCE_STEP)
    ripples.push({ x, y, age: 0, radius, combo: rippleCombo })
    for (const node of nodes) {
      const dx = node.x - x
      const dy = node.y - y
      const dist = Math.hypot(dx, dy)
      if (dist > 0 && dist < radius) {
        const push = (1 - dist / radius) * force
        node.vx += (dx / dist) * push
        node.vy += (dy / dist) * push
      }
    }
  }
  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') pointer.active = false // a lifted finger stops pushing
  }
  const onPointerLeave = () => {
    pointer.active = false
  }

  resize()
  if (!document.hidden) start()
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', onVisibility)
  // A still frame (reduced motion) isn't interactive: nothing would repaint.
  if (!still) {
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)
    canvas.addEventListener('pointerleave', onPointerLeave)
  }

  return () => {
    stop()
    window.removeEventListener('resize', resize)
    document.removeEventListener('visibilitychange', onVisibility)
    canvas.removeEventListener('pointermove', onPointerMove)
    canvas.removeEventListener('pointerdown', onPointerDown)
    canvas.removeEventListener('pointerup', onPointerUp)
    canvas.removeEventListener('pointercancel', onPointerUp)
    canvas.removeEventListener('pointerleave', onPointerLeave)
  }
}

/*
 * Modal behaviour is split with the parent (App.tsx): while this is open, App puts everything else
 * in a <div inert>, so focus can't leave the dialog, and after onDone it moves focus to <main>.
 * Render this only that way.
 */
interface Props {
  name: string
  title: string
  /** Called once the exit animation has finished; the parent then unmounts the intro. */
  onDone: () => void
}

export function Intro({ name, title, onDone }: Props) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const closingRef = useRef(false)
  const onDoneRef = useRef(onDone)
  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  // Canvas simulation, stopped on unmount.
  useEffect(() => {
    const canvas = canvasRef.current
    return canvas ? runSimulation(canvas) : undefined
  }, [])

  // While open: the page behind doesn't scroll, the Enter button has focus, and Enter/Escape close.
  useEffect(() => {
    const root = document.documentElement
    const previousOverflow = root.style.overflow
    root.style.overflow = 'hidden'
    buttonRef.current?.focus({ preventScroll: true })

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === 'Escape') {
        event.preventDefault() // stops the focused button from also firing a click
        close()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      root.style.overflow = previousOverflow
    }
  }, [])

  function close() {
    if (closingRef.current) return
    closingRef.current = true
    const overlay = overlayRef.current
    if (!overlay || prefersReducedMotion() || typeof overlay.animate !== 'function') {
      onDoneRef.current()
      return
    }
    // Fade out while the overlay is clipped away upward, revealing the page.
    overlay
      .animate(
        [
          { opacity: 1, clipPath: 'inset(0 0 0 0)' },
          { opacity: 0, clipPath: 'inset(0 0 100% 0)' },
        ],
        { duration: duration.slow, easing: easing.inOut, fill: 'forwards' },
      )
      .finished.catch(() => {}) // cancelled (e.g. unmounted): close anyway
      .finally(() => onDoneRef.current())
  }

  return (
    <div
      ref={overlayRef}
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-title"
      aria-describedby="intro-hint"
    >
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      <div className={styles.content}>
        <p className={styles.eyebrow}>{title}</p>
        <h1 id="intro-title" className={styles.name}>
          {name}
        </h1>
        <p id="intro-hint" className={styles.hint}>
          Carpe diem
        </p>
        <button ref={buttonRef} type="button" className={`button button-primary ${styles.enter}`} onClick={close}>
          Enter site
        </button>
        <p className={styles.keys} aria-hidden="true">
          or press <kbd>Enter</kbd>
        </p>
      </div>
    </div>
  )
}
