// Full-screen slide deck engine, shared by Experience and Interests (decisions/0018 notes).
import { REDUCED_MOTION_QUERY } from './motion.ts'

/** Scroll distance per slide, as a share of the viewport height. */
const SEGMENT_VH = 0.8
/** Distance from a slide's own point (in slides) where it is fully shown, and where it's gone. */
const FULL_UNTIL = 0.3
const GONE_AT = 0.45 // < 0.5: two slides are never visible at once (a short gap between them)
/** Sideways drift while fading, along the timeline: less on narrow screens, where the slide fills the width. */
const SHIFT_PX = 32
const SHIFT_PX_NARROW = 12
const NARROW_MAX_WIDTH = 640 // px, viewport width below which SHIFT_PX_NARROW is used

/** Distance from the top of the document, ignoring CSS transforms. */
function documentTop(element: HTMLElement): number {
  let top = 0
  for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) {
    top += node.offsetTop
  }
  return top
}

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1)

export interface StageParts {
  scroller: HTMLElement
  /** The slides, in order. */
  entries: HTMLElement[]
  /** One timeline button per slide. */
  nodes: HTMLButtonElement[]
  /** The timeline (Left/Right arrow keys). */
  nav: HTMLElement
  /** The progress line's cyan fill (scaleX). */
  fill: HTMLElement
  /** Called when the active slide changes (not per frame), e.g. to pause work on hidden slides. */
  onActive?: (index: number) => void
}

/**
 * Drives a full-screen slide deck (decisions/0018 notes; styles in components/Deck.module.css). Two modes, same layout:
 * - "pinned" (default): the section is one screen tall plus SEGMENT_VH of a screen per further
 *   slide, and its viewport is sticky. Scroll position maps to a point on the timeline; slides
 *   fade and drift sideways by it, like the timeline: forward, the old slide leaves to the left
 *   and the next arrives from the right; backward is the mirror image. Geometry is measured only on resize; each frame writes opacity and
 *   transform only. Timeline clicks and arrow keys scroll smoothly to a slide.
 * - "static" (reduced motion): one screen, no pinning, no animation. Timeline clicks and arrow
 *   keys swap the slide at once.
 * No React state: nothing re-renders while scrolling. Returns its cleanup.
 */
export function runStage({ scroller, entries, nodes, nav, fill, onActive }: StageParts): () => void {
  const reducedQuery = matchMedia(REDUCED_MOTION_QUERY)
  const last = entries.length - 1
  let pinned = false
  let frame = 0
  let top = 0 // scroller's document offset
  let segment = 0 // px of scrolling per slide
  let active = -1
  let shift = SHIFT_PX // px, set on measure (viewport width), not per frame

  /** Marks one slide active: only it is visible to screen readers and reachable by Tab. */
  const setActive = (index: number) => {
    if (index === active) return
    active = index
    entries.forEach((entry, i) => {
      const on = i === index
      entry.toggleAttribute('data-active', on)
      entry.inert = !on
      if (on) entry.removeAttribute('aria-hidden')
      else entry.setAttribute('aria-hidden', 'true')
    })
    nodes.forEach((node, i) => {
      if (i === index) node.setAttribute('aria-current', 'step')
      else node.removeAttribute('aria-current')
    })
    onActive?.(index)
  }

  const fillTo = (progress: number) => {
    fill.style.transform = `scaleX(${clamp01(progress).toFixed(4)})`
  }

  const update = () => {
    frame = 0
    const distance = segment * last
    const progress = distance > 0 ? clamp01((window.scrollY - top) / distance) : 0
    const position = progress * last // 0 … last
    fillTo(progress)
    entries.forEach((entry, i) => {
      const offset = position - i // > 0: scrolled past it, < 0: still to come
      const fade = clamp01((Math.abs(offset) - FULL_UNTIL) / (GONE_AT - FULL_UNTIL))
      entry.style.opacity = (1 - fade).toFixed(3)
      // Already passed: drifts out to the left. Still to come: waits on the right and settles in.
      // Scrolling back reverses it, since it follows the position only.
      const x = offset > 0 ? -fade * shift : fade * shift
      entry.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`
    })
    setActive(Math.round(position))
  }

  // The height depends only on the viewport height and the slide count, so it is written at once
  // (no layout read). The document offset is a layout read: it waits for the next frame, after every
  // deck has written its height, so decks never interleave write, read, write, read.
  let measureFrame = 0
  let topStale = true
  const writeHeight = () => {
    segment = Math.round(window.innerHeight * SEGMENT_VH)
    shift = window.innerWidth < NARROW_MAX_WIDTH ? SHIFT_PX_NARROW : SHIFT_PX
    const height = `${window.innerHeight + segment * last}px`
    if (scroller.style.height !== height) scroller.style.height = height
    topStale = true
  }
  const readTop = () => {
    top = documentTop(scroller)
    topStale = false
    update()
  }
  /** Re-measures in the next frame: at most one measure per frame, however many triggers fire. */
  const scheduleMeasure = () => {
    if (!pinned) return
    writeHeight()
    if (measureFrame) return
    measureFrame = requestAnimationFrame(() => {
      measureFrame = 0
      if (pinned) readTop()
    })
  }

  const onScroll = () => {
    if (pinned && !frame) frame = requestAnimationFrame(update)
  }

  /** Timeline click or arrow key. */
  const goTo = (index: number) => {
    const target = Math.min(Math.max(index, 0), last)
    if (pinned) {
      if (topStale) readTop() // clicked before the first frame measured it
      window.scrollTo({ top: top + segment * target, behavior: 'smooth' })
    } else {
      setActive(target)
      fillTo(last > 0 ? target / last : 0)
    }
    return target
  }
  const clickHandlers = nodes.map((_, i) => () => goTo(i))
  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const target = goTo(Math.max(active, 0) + step)
    nodes[target]?.focus({ preventScroll: true })
  }

  const clearMotion = () => {
    cancelAnimationFrame(frame)
    frame = 0
    cancelAnimationFrame(measureFrame)
    measureFrame = 0
    scroller.style.removeProperty('height')
    for (const entry of entries) {
      entry.style.removeProperty('opacity')
      entry.style.removeProperty('transform')
    }
  }

  const apply = () => {
    pinned = !reducedQuery.matches && entries.length > 1
    scroller.dataset.mode = pinned ? 'pinned' : 'static'
    if (pinned) {
      scheduleMeasure()
    } else {
      clearMotion()
      const keep = Math.max(active, 0)
      active = -1
      setActive(keep)
      fillTo(last > 0 ? keep / last : 0)
    }
  }

  // Re-measure when the viewport or the page above changes size (fonts, images, sections).
  const resizeObserver = new ResizeObserver(scheduleMeasure)
  resizeObserver.observe(document.body)
  window.addEventListener('resize', scheduleMeasure)
  window.addEventListener('scroll', onScroll, { passive: true })
  reducedQuery.addEventListener('change', apply)
  nodes.forEach((node, i) => node.addEventListener('click', clickHandlers[i]))
  nav.addEventListener('keydown', onKeyDown)
  apply()

  return () => {
    resizeObserver.disconnect()
    window.removeEventListener('resize', scheduleMeasure)
    window.removeEventListener('scroll', onScroll)
    reducedQuery.removeEventListener('change', apply)
    nodes.forEach((node, i) => node.removeEventListener('click', clickHandlers[i]))
    nav.removeEventListener('keydown', onKeyDown)
    clearMotion()
    delete scroller.dataset.mode
    fill.style.removeProperty('transform')
    for (const entry of entries) {
      entry.removeAttribute('data-active')
      entry.removeAttribute('aria-hidden')
      entry.inert = false
    }
    for (const node of nodes) node.removeAttribute('aria-current')
  }
}
