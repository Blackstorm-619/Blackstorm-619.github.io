import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { InterestGroup } from '../../../shared/types.ts'
import { runStage } from '../lib/deck.ts'
import deck from './Deck.module.css'
import { FigurineShelf } from './FigurineShelf.tsx'
import styles from './Interests.module.css'
import { MusicShelf } from './MusicShelf.tsx'
import { PosterLoops } from './PosterLoops.tsx'

interface Props {
  groups: InterestGroup[]
}

interface Slide {
  key: string
  /** Timeline label on wide screens (and the slide's accessible name). */
  title: string
  /** Timeline label at 760px and below. */
  short: string
  content: ReactNode
}

/** ["Movies", "Anime", "Games"] -> "Movies, Anime & Games". */
const joinTitles = (titles: string[]) =>
  titles.length > 1 ? `${titles.slice(0, -1).join(', ')} & ${titles[titles.length - 1]}` : (titles[0] ?? '')

/**
 * Interests (milestone 8, decisions/0018, 0020, 0022): the same full-screen slide deck as
 * Experience (lib/deck.ts, Deck.module.css), with three slides built from the config's groups:
 * Music (player, cover and record, tray), Watch (all `posters` groups side by side) and Sports
 * (each `figurines` group). The poster loops run only while their slide is the active one.
 */
export function Interests({ groups }: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const entryRefs = useRef<(HTMLElement | null)[]>([])
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([])
  const navRef = useRef<HTMLElement>(null)
  const fillRef = useRef<HTMLSpanElement>(null)
  // Changes only when the active slide changes (not per scroll frame).
  const [activeKey, setActiveKey] = useState<string | null>(null)

  const music = groups.find((g) => g.layout === 'music' && g.items.length > 0)
  const posters = groups.flatMap((g) => (g.layout === 'posters' ? [g] : []))
  const figurines = groups.flatMap((g) => (g.layout === 'figurines' ? [g] : []))

  // Slide order (owner request 2026-12-30): Watch first, so the section opens on a full-width slide under the
  // heading, then Music, then Sports.
  const slides: Slide[] = []
  if (posters.length > 0) {
    slides.push({
      key: 'watch',
      title: joinTitles(posters.map((g) => g.group)),
      short: 'Watch',
      content: <PosterLoops groups={posters} paused={activeKey !== 'watch'} />,
    })
  }
  if (music?.layout === 'music') {
    slides.push({ key: 'music', title: music.group, short: 'Music', content: <MusicShelf items={music.items} /> })
  }
  for (const group of figurines) {
    slides.push({
      key: `figurines-${group.group}`,
      title: group.group,
      short: 'Sports',
      content: <FigurineShelf items={group.items} />,
    })
  }
  const keys = slides.map((slide) => slide.key).join('|')

  useEffect(() => {
    const scroller = scrollerRef.current
    const nav = navRef.current
    const fill = fillRef.current
    const entries = entryRefs.current.filter((el): el is HTMLElement => el !== null)
    const nodes = nodeRefs.current.filter((el): el is HTMLButtonElement => el !== null)
    if (!scroller || !nav || !fill || entries.length === 0) return
    const slideKeys = keys.split('|')
    return runStage({
      scroller,
      entries,
      nodes,
      nav,
      fill,
      onActive: (index) => setActiveKey(slideKeys[index] ?? null),
    })
  }, [keys])

  if (slides.length === 0) return null

  return (
    <section id="interests" className={deck.section}>
      <div ref={scrollerRef} className={deck.scroller}>
        <div className={`${deck.viewport} ${styles.viewport}`}>
          <h2 className={`container ${deck.title}`}>Interests</h2>

          <div className={`container ${deck.stage}`}>
            {slides.map((slide, index) => (
              <article
                key={slide.key}
                ref={(el) => {
                  entryRefs.current[index] = el
                }}
                className={`${deck.slide} ${styles.slide}${slide.key !== 'watch' ? ` ${styles.centred}` : ''}`}
                aria-label={slide.title}
              >
                <h3 className="sr-only">{slide.title}</h3>
                {slide.content}
              </article>
            ))}
          </div>

          {/* Jump to a slide (click, or Left/Right arrows). The line fills with cyan as you go. */}
          <nav
            ref={navRef}
            className={`container ${deck.timeline}`}
            aria-label="Interests slides"
            style={{ '--count': slides.length } as CSSProperties}
          >
            <div className={deck.rail}>
              <div className={deck.line} aria-hidden="true">
                <span ref={fillRef} className={deck.fill} />
              </div>
              <ol className={deck.nodes}>
                {slides.map((slide, index) => (
                  <li key={slide.key}>
                    <button
                      ref={(el) => {
                        nodeRefs.current[index] = el
                      }}
                      type="button"
                      className={deck.node}
                      aria-label={slide.title}
                    >
                      <span className={deck.dot} aria-hidden="true" />
                      <span className={deck.nodeLabel} aria-hidden="true">
                        {slide.title}
                      </span>
                      <span className={deck.nodeShort} aria-hidden="true">
                        {slide.short}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </nav>
        </div>
      </div>
    </section>
  )
}
