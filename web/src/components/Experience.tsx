import { useEffect, useRef, type CSSProperties } from 'react'
import type { ExperienceEntry } from '../../../shared/types.ts'
import { REDUCED_MOTION_QUERY } from '../lib/motion.ts'
import styles from './Experience.module.css'

interface Props {
  experience: ExperienceEntry[]
}

/** Scroll distance per slide, as a share of the viewport height. */
const SEGMENT_VH = 0.8
/** Distance from a slide's own point (in slides) where it is fully shown, and where it's gone. */
const FULL_UNTIL = 0.2
const GONE_AT = 0.45 // < 0.5: two slides are never visible at once (a short gap between them)
const SHIFT_PX = 32 // sideways drift while fading, along the timeline

/** "Aug 2025"–"Dec 2025" -> "Aug–Dec 2025"; "2022"–"2024" -> "2022–2024"; one date as is. */
function compactDates({ start, end }: ExperienceEntry): string {
  if (start && end) {
    const [startMonth, startYear] = start.split(' ')
    const [endMonth, endYear] = end.split(' ')
    if (startYear && endYear && startYear === endYear) return `${startMonth}–${endMonth} ${endYear}`
    return `${start}–${end}`
  }
  return start ?? end ?? ''
}

/** Distance from the top of the document, ignoring CSS transforms. */
function documentTop(element: HTMLElement): number {
  let top = 0
  for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) {
    top += node.offsetTop
  }
  return top
}

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1)

interface StageParts {
  scroller: HTMLElement
  entries: HTMLElement[]
  nodes: HTMLButtonElement[]
  nav: HTMLElement
  fill: HTMLElement
}

/**
 * Drives the full-screen stage (decisions/0018 notes). Two modes, same layout:
 * - "pinned" (default): the section is one screen tall plus SEGMENT_VH of a screen per further
 *   slide, and its viewport is sticky. Scroll position maps to a point on the timeline; slides
 *   fade and drift sideways by it, like the timeline: forward, the old slide leaves to the left
 *   and the next arrives from the right; backward is the mirror image. Geometry is measured only on resize; each frame writes opacity and
 *   transform only. Timeline clicks and arrow keys scroll smoothly to a slide.
 * - "static" (reduced motion): one screen, no pinning, no animation. Timeline clicks and arrow
 *   keys swap the slide at once.
 * No React state: nothing re-renders while scrolling. Returns its cleanup.
 */
function runStage({ scroller, entries, nodes, nav, fill }: StageParts): () => void {
  const reducedQuery = matchMedia(REDUCED_MOTION_QUERY)
  const last = entries.length - 1
  let pinned = false
  let frame = 0
  let top = 0 // scroller's document offset
  let segment = 0 // px of scrolling per slide
  let active = -1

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
      const x = offset > 0 ? -fade * SHIFT_PX : fade * SHIFT_PX
      entry.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`
    })
    setActive(Math.round(position))
  }

  const measure = () => {
    if (!pinned) return
    segment = Math.round(window.innerHeight * SEGMENT_VH)
    const height = `${window.innerHeight + segment * last}px`
    if (scroller.style.height !== height) scroller.style.height = height
    top = documentTop(scroller)
    update()
  }

  const onScroll = () => {
    if (pinned && !frame) frame = requestAnimationFrame(update)
  }

  /** Timeline click or arrow key. */
  const goTo = (index: number) => {
    const target = Math.min(Math.max(index, 0), last)
    if (pinned) {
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
      measure()
    } else {
      clearMotion()
      const keep = Math.max(active, 0)
      active = -1
      setActive(keep)
      fillTo(last > 0 ? keep / last : 0)
    }
  }

  // Re-measure when the viewport or the page above changes size (fonts, images, sections).
  const resizeObserver = new ResizeObserver(measure)
  resizeObserver.observe(document.body)
  window.addEventListener('resize', measure)
  window.addEventListener('scroll', onScroll, { passive: true })
  reducedQuery.addEventListener('change', apply)
  nodes.forEach((node, i) => node.addEventListener('click', clickHandlers[i]))
  nav.addEventListener('keydown', onKeyDown)
  apply()

  return () => {
    resizeObserver.disconnect()
    window.removeEventListener('resize', measure)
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

export function Experience({ experience }: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const entryRefs = useRef<(HTMLElement | null)[]>([])
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([])
  const navRef = useRef<HTMLElement>(null)
  const fillRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const scroller = scrollerRef.current
    const nav = navRef.current
    const fill = fillRef.current
    const entries = entryRefs.current.filter((el): el is HTMLElement => el !== null)
    const nodes = nodeRefs.current.filter((el): el is HTMLButtonElement => el !== null)
    if (!scroller || !nav || !fill || entries.length === 0) return
    return runStage({ scroller, entries, nodes, nav, fill })
  }, [experience.length])

  if (experience.length === 0) return null

  return (
    <section id="experience" className={styles.section}>
      <div ref={scrollerRef} className={styles.scroller}>
        <div className={styles.viewport}>
          <h2 className={`container ${styles.title}`}>Experience</h2>

          <div className={`container ${styles.stage}`}>
            {experience.map((entry, index) => {
              const dates = compactDates(entry)
              const subtitle = [entry.org, entry.label].filter(Boolean).join(' · ')
              return (
                <article
                  key={`${entry.role}-${index}`}
                  ref={(el) => {
                    entryRefs.current[index] = el
                  }}
                  className={`${styles.entry} glow-card`}
                  aria-label={entry.role}
                >
                  <p className={styles.eyebrow}>
                    {String(index + 1).padStart(2, '0')}
                    {dates && ` · ${dates}`}
                  </p>
                  <h3 className={styles.role}>{entry.role}</h3>
                  {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
                  <ul className={styles.points}>
                    {entry.highlights.map((point) => {
                      if (typeof point === 'string') return <li key={point}>{point}</li>
                      return (
                        <li key={point.text}>
                          {point.text}{' '}
                          <a href={point.url} target="_blank" rel="noreferrer" className={styles.pointLink}>
                            View<span className="sr-only"> ({point.text})</span> <span aria-hidden="true">→</span>
                          </a>
                        </li>
                      )
                    })}
                  </ul>
                </article>
              )
            })}
          </div>

          {/* Jump to a slide (click, or Left/Right arrows). The line fills with cyan as you go. */}
          <nav
            ref={navRef}
            className={`container ${styles.timeline}`}
            aria-label="Experience slides"
            style={{ '--count': experience.length } as CSSProperties}
          >
            <div className={styles.rail}>
              <div className={styles.line} aria-hidden="true">
                <span ref={fillRef} className={styles.fill} />
              </div>
              <ol className={styles.nodes}>
                {experience.map((entry, index) => {
                  const dates = compactDates(entry)
                  return (
                    <li key={`${entry.role}-${index}`}>
                      <button
                        ref={(el) => {
                          nodeRefs.current[index] = el
                        }}
                        type="button"
                        className={styles.node}
                        aria-label={dates ? `${entry.role}, ${dates}` : entry.role}
                      >
                        <span className={styles.dot} aria-hidden="true" />
                        <span className={styles.nodeLabel} aria-hidden="true">
                          {entry.role}
                        </span>
                        <span className={styles.nodeShort} aria-hidden="true">
                          {entry.shortTitle ?? entry.role}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </div>
          </nav>
        </div>
      </div>
    </section>
  )
}
