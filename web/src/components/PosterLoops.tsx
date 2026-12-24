import { useEffect, useRef, type CSSProperties } from 'react'
import type { PosterItem } from '../../../shared/types.ts'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.ts'
import styles from './PosterLoops.module.css'

// Tuning (decisions/0018). Speeds are px/s; negative moves the posters up.
/** Idle drift speed. */
const BASE_SPEED = 26
/** Share of the idle speed while the mouse is over a frame (it slows, it doesn't stop). */
const HOVER_SPEED_FACTOR = 0.28
/** How fast a flick's momentum fades back to the drift (per second; higher = shorter glide). */
const VELOCITY_DAMPING = 2.4
/** Cap for flick and wheel speed. */
const MAX_SCROLL_SPEED = 2600
/** Wheel: px/s of momentum added per px of wheel delta (the delta itself also moves the posters 1:1). */
const WHEEL_IMPULSE = 6
/** Arrow keys: px/s of momentum per press. */
const KEY_IMPULSE = 700
/** Longest frame step, so a background tab doesn't jump the loop on return. */
const MAX_FRAME_SECONDS = 0.05

interface Group {
  group: string
  items: PosterItem[]
}

/**
 * Movies, Anime and Games (milestone 8): one recessed frame per group whose posters drift up in
 * an endless loop. The list is drawn twice and a requestAnimationFrame loop writes
 * translate3d(0, offset, 0) to the track, wrapping the offset by half the track's height, both
 * ways. No React re-renders per frame. Hover slows the drift; dragging with a mouse or pen
 * scrubs 1:1 and a flick keeps gliding, easing back to the drift; once a frame is clicked or
 * focused, the wheel and Up/Down arrows scroll it too (otherwise the wheel scrolls the page).
 * Each frame runs only while on screen, and not at all while `paused` (e.g. its deck slide is
 * hidden). Reduced motion: no drift, a plain scrollable column.
 */
export function PosterLoops({ groups, paused = false }: { groups: Group[]; paused?: boolean }) {
  const reduced = usePrefersReducedMotion()
  return (
    <div className={styles.grid} data-motion={reduced ? undefined : ''}>
      {groups.map(({ group, items }) => (
        <Frame key={group} group={group} items={items} animate={!reduced && !paused} />
      ))}
    </div>
  )
}

function Frame({ group, items, animate }: Group & { animate: boolean }) {
  const windowRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const id = `posters-${group.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

  useEffect(() => {
    const frameWindow = windowRef.current
    const track = trackRef.current
    if (!animate || !frameWindow || !track) return
    return runLoop(frameWindow, track)
  }, [animate])

  const list = (copy: boolean) => (
    <ul className={styles.list} aria-hidden={copy || undefined}>
      {items.map((item, index) => (
        <li key={`${item.title}-${index}`} className={styles.item}>
          <Poster item={item} group={group} index={index} />
        </li>
      ))}
    </ul>
  )

  return (
    <section className={styles.frame} aria-labelledby={id}>
      <h3 id={id} className={styles.frameTitle}>
        {group}
      </h3>
      {/* Focusable: keyboard users can scroll it (Up/Down) and screen readers get its name. */}
      <div
        ref={windowRef}
        className={styles.window}
        role="region"
        tabIndex={0}
        aria-label={`${group}: ${items.length} titles`}
      >
        <div ref={trackRef} className={styles.track}>
          {list(false)}
          {list(true)}
        </div>
      </div>
    </section>
  )
}

/** The physics loop for one frame. Returns its cleanup. */
function runLoop(frameWindow: HTMLElement, track: HTMLElement): () => void {
  let half = track.offsetHeight / 2 // one copy of the list
  let offset = 0 // px, wrapped into [-half, 0)
  let velocity = -BASE_SPEED
  let hovered = false
  let drag: { pointerId: number; lastY: number; lastTime: number; speed: number } | null = null
  let frame = 0
  let last = 0
  let visible = false

  const clampSpeed = (v: number) => Math.max(-MAX_SCROLL_SPEED, Math.min(MAX_SCROLL_SPEED, v))
  const write = () => {
    if (half > 0) offset = (((offset % half) + half) % half) - half // wrap both ways
    track.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`
  }

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const dt = last ? Math.min((now - last) / 1000, MAX_FRAME_SECONDS) : 0
    last = now
    if (drag) return // the pointer moves the posters while dragging
    const target = -BASE_SPEED * (hovered ? HOVER_SPEED_FACTOR : 1)
    // Momentum (or the hover slow-down) eases exponentially toward the drift speed.
    velocity += (target - velocity) * (1 - Math.exp(-VELOCITY_DAMPING * dt))
    offset += velocity * dt
    write()
  }

  const start = () => {
    if (frame || !visible) return
    last = 0
    frame = requestAnimationFrame(tick)
  }
  const stop = () => {
    cancelAnimationFrame(frame)
    frame = 0
  }

  // Run only while on screen.
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) start()
    else stop()
  })
  observer.observe(frameWindow)

  // Fonts and lazy images change the track's height: keep the wrap length in step.
  const resizeObserver = new ResizeObserver(() => {
    half = track.offsetHeight / 2
    write()
  })
  resizeObserver.observe(track)

  const onPointerEnter = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') hovered = true
  }
  const onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') hovered = false
  }

  // Drag (mouse and pen; touch keeps scrolling the page, see the CSS touch-action).
  const onPointerDown = (event: PointerEvent) => {
    if (drag || event.pointerType === 'touch' || event.button !== 0) return // one drag at a time
    drag = { pointerId: event.pointerId, lastY: event.clientY, lastTime: event.timeStamp, speed: 0 }
    try {
      frameWindow.setPointerCapture(event.pointerId)
    } catch {
      // Pointer already gone: the drag still works while the pointer stays over the frame.
    }
    frameWindow.dataset.dragging = ''
  }
  const onPointerMove = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointerId) return
    const dy = event.clientY - drag.lastY
    const dt = Math.max((event.timeStamp - drag.lastTime) / 1000, 0.001)
    offset += dy // 1:1
    // Smoothed pointer speed, for the flick.
    drag.speed = drag.speed * 0.6 + (dy / dt) * 0.4
    drag.lastY = event.clientY
    drag.lastTime = event.timeStamp
    write()
  }
  const endDrag = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointerId) return
    // A pause before letting go means no flick.
    const idle = event.timeStamp - drag.lastTime > 80
    velocity = idle ? -BASE_SPEED : clampSpeed(drag.speed)
    drag = null
    delete frameWindow.dataset.dragging
  }

  // Wheel and arrow keys only once the frame is focused (clicked or tabbed to).
  const focused = () => frameWindow.contains(document.activeElement)
  const onWheel = (event: WheelEvent) => {
    if (!focused()) return // let the page scroll
    event.preventDefault()
    const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaMode === 2 ? event.deltaY * 400 : event.deltaY
    offset -= delta
    velocity = clampSpeed(velocity - delta * WHEEL_IMPULSE)
    write()
  }
  const onKeyDown = (event: KeyboardEvent) => {
    // Escape hands the wheel back to the page.
    if (event.key === 'Escape') return frameWindow.blur()
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    event.preventDefault()
    velocity = clampSpeed(velocity - step * KEY_IMPULSE)
  }

  frameWindow.addEventListener('pointerenter', onPointerEnter)
  frameWindow.addEventListener('pointerleave', onPointerLeave)
  frameWindow.addEventListener('pointerdown', onPointerDown)
  frameWindow.addEventListener('pointermove', onPointerMove)
  frameWindow.addEventListener('pointerup', endDrag)
  frameWindow.addEventListener('pointercancel', endDrag)
  frameWindow.addEventListener('lostpointercapture', endDrag) // capture taken away without a pointerup
  frameWindow.addEventListener('wheel', onWheel, { passive: false })
  frameWindow.addEventListener('keydown', onKeyDown)
  write()

  return () => {
    stop()
    observer.disconnect()
    resizeObserver.disconnect()
    frameWindow.removeEventListener('pointerenter', onPointerEnter)
    frameWindow.removeEventListener('pointerleave', onPointerLeave)
    frameWindow.removeEventListener('pointerdown', onPointerDown)
    frameWindow.removeEventListener('pointermove', onPointerMove)
    frameWindow.removeEventListener('pointerup', endDrag)
    frameWindow.removeEventListener('pointercancel', endDrag)
    frameWindow.removeEventListener('lostpointercapture', endDrag)
    frameWindow.removeEventListener('wheel', onWheel)
    frameWindow.removeEventListener('keydown', onKeyDown)
    delete frameWindow.dataset.dragging
    track.style.removeProperty('transform')
  }
}

function Poster({ item, group, index }: { item: PosterItem; group: string; index: number }) {
  if (item.poster) {
    return (
      <figure className={styles.poster}>
        <img className={styles.image} src={item.poster} alt={`${item.title} poster`} loading="lazy" decoding="async" />
        <figcaption className={styles.caption}>
          <span className={styles.captionTitle}>{item.title}</span>
          {item.note && <span className={styles.note}>{item.note}</span>}
        </figcaption>
      </figure>
    )
  }
  // Typographic poster until an image is added. The tint varies a little from poster to poster.
  return (
    <div className={`${styles.poster} ${styles.typePoster}`} style={{ '--tint': index % 3 } as CSSProperties}>
      <span className={styles.badge}>{group}</span>
      <span className={styles.number} aria-hidden="true">
        {String(index + 1).padStart(2, '0')}
      </span>
      <span className={styles.typeTitle}>{item.title}</span>
      {item.note && <span className={styles.note}>{item.note}</span>}
    </div>
  )
}
