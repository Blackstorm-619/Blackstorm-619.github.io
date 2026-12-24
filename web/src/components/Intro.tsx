import { useEffect, useRef, useState } from 'react'
import { markIntroSeen } from '../lib/intro.ts'
import { duration, easing, prefersReducedMotion } from '../lib/motion.ts'
import styles from './Intro.module.css'

// Interactive intro (decisions/0019): cyan nodes on a canvas that react to the pointer. Visitors can
// drag nodes and tap to send a ripple; only the Enter button or the Enter/Escape keys close it.

// --- Simulation tuning ------------------------------------------------------------------------
const AREA_PER_NODE = 16_000 // px² of screen per node
const MIN_NODES = 24
const MAX_NODES = 90
const LINK_DISTANCE = 120
const POINTER_RADIUS = 140 // nodes inside this are pushed away from the cursor
const POINTER_FORCE = 0.33 // gentle: nodes drift aside rather than scatter
const GRAB_RADIUS = 36 // pointer-down this close to a node picks it up
const RIPPLE_RADIUS = 220
const RIPPLE_FORCE = 3.8
const DAMPING = 0.975 // per 60 Hz frame; lower = pushes fade out sooner
const MIN_SPEED = 0.12 // nodes never stop drifting completely
const MAX_SPEED = 8 // also caps flung nodes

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
}

function runSimulation(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#22d3ee'
  // Reduced motion (only reachable with ?intro=1): one still frame, no animation loop.
  const still = prefersReducedMotion()

  let width = 0
  let height = 0
  let nodes: Node[] = []
  const ripples: Ripple[] = []
  const pointer = { x: 0, y: 0, active: false }
  let grabbed: { node: Node; id: number; lastX: number; lastY: number; vx: number; vy: number } | null = null

  const randomNode = (): Node => {
    const angle = Math.random() * Math.PI * 2
    const speed = 0.2 + Math.random() * 0.4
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
    for (const node of nodes) {
      if (grabbed?.node === node) continue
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
      const damping = DAMPING ** dt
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
    for (const ripple of ripples) ripple.age += 0.025 * dt
    while (ripples.length && ripples[0].age >= 1) ripples.shift()
  }

  const draw = () => {
    ctx.clearRect(0, 0, width, height)
    ctx.strokeStyle = accent
    ctx.fillStyle = accent
    ctx.lineWidth = 1
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i]
        const b = nodes[j]
        const dist = Math.hypot(a.x - b.x, a.y - b.y)
        if (dist < LINK_DISTANCE) {
          ctx.globalAlpha = (1 - dist / LINK_DISTANCE) * 0.35
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
        }
      }
    }
    for (const node of nodes) {
      ctx.globalAlpha = grabbed?.node === node ? 1 : 0.85
      ctx.beginPath()
      ctx.arc(node.x, node.y, grabbed?.node === node ? node.r + 2 : node.r, 0, Math.PI * 2)
      ctx.fill()
    }
    for (const ripple of ripples) {
      ctx.globalAlpha = (1 - ripple.age) * 0.5
      ctx.beginPath()
      ctx.arc(ripple.x, ripple.y, ripple.age * RIPPLE_RADIUS, 0, Math.PI * 2)
      ctx.stroke()
    }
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

  // --- Pointer: hover pushes, drag moves a node, tap elsewhere sends a ripple -----------------
  // The canvas fills the viewport from 0,0 (fixed overlay), so viewport coordinates are canvas coordinates.
  const local = (event: PointerEvent) => ({ x: event.clientX, y: event.clientY })
  const onPointerMove = (event: PointerEvent) => {
    const p = local(event)
    pointer.x = p.x
    pointer.y = p.y
    pointer.active = true
    if (grabbed && event.pointerId === grabbed.id) {
      grabbed.vx = p.x - grabbed.lastX
      grabbed.vy = p.y - grabbed.lastY
      grabbed.lastX = p.x
      grabbed.lastY = p.y
      grabbed.node.x = p.x
      grabbed.node.y = p.y
    }
  }
  const onPointerDown = (event: PointerEvent) => {
    const p = local(event)
    let nearest: Node | null = null
    let nearestDist = GRAB_RADIUS
    for (const node of nodes) {
      const dist = Math.hypot(node.x - p.x, node.y - p.y)
      if (dist < nearestDist) {
        nearest = node
        nearestDist = dist
      }
    }
    if (nearest) {
      grabbed = { node: nearest, id: event.pointerId, lastX: p.x, lastY: p.y, vx: 0, vy: 0 }
      canvas.setPointerCapture(event.pointerId)
      return
    }
    ripples.push({ x: p.x, y: p.y, age: 0 })
    for (const node of nodes) {
      const dx = node.x - p.x
      const dy = node.y - p.y
      const dist = Math.hypot(dx, dy)
      if (dist > 0 && dist < RIPPLE_RADIUS) {
        const push = (1 - dist / RIPPLE_RADIUS) * RIPPLE_FORCE
        node.vx += (dx / dist) * push
        node.vy += (dy / dist) * push
      }
    }
  }
  const release = (event: PointerEvent) => {
    if (grabbed && event.pointerId === grabbed.id) {
      grabbed.node.vx = grabbed.vx // fling with the last movement
      grabbed.node.vy = grabbed.vy
      grabbed = null
    }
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
    canvas.addEventListener('pointerup', release)
    canvas.addEventListener('pointercancel', release)
    canvas.addEventListener('pointerleave', onPointerLeave)
  }

  return () => {
    stop()
    window.removeEventListener('resize', resize)
    document.removeEventListener('visibilitychange', onVisibility)
    canvas.removeEventListener('pointermove', onPointerMove)
    canvas.removeEventListener('pointerdown', onPointerDown)
    canvas.removeEventListener('pointerup', release)
    canvas.removeEventListener('pointercancel', release)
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
  // Read once: with reduced motion (only reachable via ?intro=1) the canvas is a still frame.
  const [still] = useState(prefersReducedMotion)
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
    markIntroSeen()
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
          {still ? 'Welcome.' : 'Move, tap or drag to play with the nodes.'}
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
