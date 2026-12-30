import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { CaseStudy, Repo } from '../../../shared/types.ts'
import type { ProjectInfo } from '../lib/api.ts'
import { duration, easing, prefersReducedMotion } from '../lib/motion.ts'
import styles from './CaseStudyDrawer.module.css'
import { MediaGallery } from './MediaGallery.tsx'

/** Case-study sections in reading order (decisions/0020). Sections without content are hidden (0026). */
const SECTIONS: {
  key: keyof Pick<CaseStudy, 'hook' | 'hardPart' | 'architecture' | 'tradeOff' | 'outcome'>
  title: string
}[] = [
  { key: 'hook', title: 'Hook' },
  { key: 'hardPart', title: 'The Hard Part' },
  { key: 'architecture', title: 'Architecture' },
  { key: 'tradeOff', title: 'Trade-off' },
  { key: 'outcome', title: 'Outcome' },
]

interface Props {
  repo: Repo
  /** Any featured project: without a case study, the drawer shows only the header, links and stack. */
  info: ProjectInfo
  /** Called after the drawer has closed (and its exit animation finished). */
  onClose: () => void
}

/**
 * Case-study drawer: a native modal <dialog> (focus trap, Esc, inert page behind) rendered into
 * <body> through a portal, so no Reveal transform can affect it. Slides in from the right; the
 * page doesn't scroll while it's open. Focus returns to the row that opened it.
 */
export function CaseStudyDrawer({ repo, info, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const scrimRef = useRef<HTMLDivElement>(null)
  const closingRef = useRef(false)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  const { caseStudy } = info
  const stack = caseStudy?.stack ?? (repo.language ? [repo.language] : [])
  // Only sections with text (or Architecture with just a diagram), numbered without gaps (0026).
  const sections = SECTIONS.filter(({ key }) => caseStudy?.[key] || (key === 'architecture' && caseStudy?.diagram))

  // Open on mount: modal, scroll lock, entrance animation.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const root = document.documentElement
    const previousOverflow = root.style.overflow
    root.style.overflow = 'hidden'
    dialog.showModal()
    if (!prefersReducedMotion()) {
      panelRef.current?.animate([{ transform: 'translate3d(100%, 0, 0)' }, { transform: 'none' }], {
        duration: duration.slow,
        easing: easing.out,
      })
      scrimRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duration.base, easing: easing.out })
    }
    return () => {
      root.style.overflow = previousOverflow
      if (dialog.open) dialog.close()
      opener?.focus({ preventScroll: true })
    }
  }, [])

  function close() {
    if (closingRef.current) return
    closingRef.current = true
    const panel = panelRef.current
    const scrim = scrimRef.current
    const finish = () => onCloseRef.current()
    if (!panel || !scrim || prefersReducedMotion()) return finish()
    const out = { duration: duration.base, easing: easing.inOut, fill: 'forwards' } as const
    Promise.all([
      panel.animate([{ transform: 'none' }, { transform: 'translate3d(100%, 0, 0)' }], out).finished,
      scrim.animate([{ opacity: 1 }, { opacity: 0 }], out).finished,
    ])
      .catch(() => {}) // cancelled: close anyway
      .finally(finish)
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="case-study-title"
      // Esc: run the animated close instead of the instant native one.
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      // Closed some other way (e.g. the browser forced it): tell the parent. The `close` event is
      // queued, so it can arrive after the dialog has been reopened: in development, StrictMode
      // runs the open effect, its cleanup (which closes the dialog) and the effect again. That
      // stale event used to unmount the drawer right after it opened. Ignore it while open.
      onClose={() => {
        if (dialogRef.current?.open) return
        if (!closingRef.current) {
          closingRef.current = true
          onCloseRef.current()
        }
      }}
    >
      <div ref={scrimRef} className={styles.scrim} onClick={close} aria-hidden="true" />
      <div ref={panelRef} className={styles.panel}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>Case study</p>
          <button type="button" className={styles.close} onClick={close} autoFocus>
            Close<span className="sr-only"> case study</span> <span aria-hidden="true">✕</span>
          </button>
        </header>

        <h2 id="case-study-title" className={styles.title}>
          {info.title}
        </h2>
        {repo.description && <p className={styles.description}>{repo.description}</p>}

        {stack.length > 0 && (
          <ul className={styles.stack} aria-label="Tech stack">
            {stack.map((tech) => (
              <li key={tech}>{tech}</li>
            ))}
          </ul>
        )}

        <div className={styles.links}>
          <a className="button button-secondary" href={repo.url} target="_blank" rel="noreferrer">
            Code on GitHub<span className="sr-only"> for {info.title}</span>
          </a>
          {repo.homepage && (
            <a className="button button-secondary" href={repo.homepage} target="_blank" rel="noreferrer">
              Live site<span className="sr-only"> for {info.title}</span>
            </a>
          )}
        </div>

        {/* Demo video, screenshot and gallery (base path already added). No empty frame without any. */}
        <MediaGallery caseStudy={caseStudy} />

        {sections.map(({ key, title }, index) => {
          const text = caseStudy?.[key]
          const diagram = key === 'architecture' ? caseStudy?.diagram : undefined
          return (
            <section key={key} className={styles.section} aria-labelledby={`case-${key}`}>
              <h3 id={`case-${key}`} className={styles.sectionTitle}>
                <span className={styles.sectionIndex} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                {title}
              </h3>
              {text && <p className={styles.text}>{text}</p>}

              {diagram && (
                <figure className={styles.diagram}>
                  <img src={diagram.src} alt={diagram.alt} loading="lazy" decoding="async" />
                </figure>
              )}
            </section>
          )
        })}
      </div>
    </dialog>,
    document.body,
  )
}
