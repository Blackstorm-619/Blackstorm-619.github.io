import { useEffect, useRef, type CSSProperties } from 'react'
import type { ExperienceEntry } from '../../../shared/types.ts'
import { runStage } from '../lib/deck.ts'
import deck from './Deck.module.css'
import styles from './Experience.module.css'

interface Props {
  experience: ExperienceEntry[]
}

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
    <section id="experience" className={deck.section}>
      <div ref={scrollerRef} className={deck.scroller}>
        <div className={deck.viewport}>
          <h2 className={`container section-title ${deck.title}`}>Experience</h2>

          <div className={`container ${deck.stage}`}>
            {experience.map((entry, index) => {
              const dates = compactDates(entry)
              const subtitle = [entry.org, entry.label].filter(Boolean).join(' · ')
              return (
                <article
                  key={`${entry.role}-${index}`}
                  ref={(el) => {
                    entryRefs.current[index] = el
                  }}
                  className={`${deck.slide} ${styles.entry} glow-card`}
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
            className={`container ${deck.timeline}`}
            aria-label="Experience slides"
            style={{ '--count': experience.length } as CSSProperties}
          >
            <div className={deck.rail}>
              <div className={deck.line} aria-hidden="true">
                <span ref={fillRef} className={deck.fill} />
              </div>
              <ol className={deck.nodes}>
                {experience.map((entry, index) => {
                  const dates = compactDates(entry)
                  return (
                    <li key={`${entry.role}-${index}`}>
                      <button
                        ref={(el) => {
                          nodeRefs.current[index] = el
                        }}
                        type="button"
                        className={deck.node}
                        aria-label={dates ? `${entry.role}, ${dates}` : entry.role}
                      >
                        <span className={deck.dot} aria-hidden="true" />
                        <span className={deck.nodeLabel} aria-hidden="true">
                          {entry.role}
                        </span>
                        <span className={deck.nodeShort} aria-hidden="true">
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
