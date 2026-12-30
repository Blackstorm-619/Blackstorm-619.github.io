import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { CaseStudy, Repo } from '../../../shared/types.ts'
import { useTheme } from '../hooks/useTheme.ts'
import { sitePath, type ProjectInfo } from '../lib/api.ts'
import { duration, easing, prefersReducedMotion } from '../lib/motion.ts'
import { projectLink } from '../lib/projectLinks.ts'
import { FigurePlate } from './FigurePlate.tsx'
import styles from './CaseStudyDrawer.module.css'
import { MediaGallery } from './MediaGallery.tsx'

/** Case-study sections in reading order (decisions/0020). Sections without content are hidden (0026). */
const SECTIONS: {
  key: keyof Pick<CaseStudy, 'hook' | 'hardPart' | 'architecture' | 'tradeOff' | 'outcome'>
  title: string
}[] = [
  { key: 'hook', title: 'Overview' },
  { key: 'hardPart', title: 'The hard part' },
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
 * Project drawer, laid out as a spec sheet: a native modal <dialog> (focus trap, Esc, inert page
 * behind) rendered into <body> through a portal, so no ancestor transform can affect it. Slides in
 * from the right (instantly under reduced motion); the page doesn't scroll while it's open. Focus
 * returns to the row that opened it.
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
  const { mode } = useTheme()
  const [copied, setCopied] = useState(false)
  const copiedTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(copiedTimer.current), [])
  const stack = caseStudy?.stack ?? (repo.language ? [repo.language] : [])
  // Only sections with text (or Architecture with just a diagram) are shown (0026).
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
    const out = { duration: duration.slow, easing: easing.out, fill: 'forwards' } as const
    Promise.all([
      panel.animate([{ transform: 'none' }, { transform: 'translate3d(100%, 0, 0)' }], out).finished,
      scrim.animate([{ opacity: 1 }, { opacity: 0 }], out).finished,
    ])
      .catch(() => {}) // cancelled: close anyway
      .finally(finish)
  }

  function copyLink() {
    const url = projectLink(window.location.origin, import.meta.env.BASE_URL, info.slug)
    navigator.clipboard
      ?.writeText(url)
      .then(() => {
        setCopied(true)
        window.clearTimeout(copiedTimer.current)
        copiedTimer.current = window.setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => {}) // clipboard blocked: the address bar still has the #slug link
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
          <button type="button" className={styles.close} onClick={close} autoFocus>
            Close<span className="sr-only"> project</span>
          </button>
        </header>

        <h2 id="case-study-title" className={styles.title}>
          {info.title}
        </h2>
        {info.result && <p className={styles.result}>{info.result}</p>}
        {repo.description && <p className={styles.description}>{repo.description}</p>}

        {stack.length > 0 && (
          <p className={styles.stack}>
            <span className="sr-only">Tech stack: </span>
            {stack.join(', ')}
          </p>
        )}

        <div className={styles.links}>
          <a className={styles.action} href={repo.url} target="_blank" rel="noreferrer">
            Code on GitHub<span className="sr-only"> for {info.title}</span>
          </a>
          {repo.homepage && (
            <a className={styles.action} href={repo.homepage} target="_blank" rel="noreferrer">
              Live site<span className="sr-only"> for {info.title}</span>
            </a>
          )}
          <a className={styles.action} href={sitePath(`/sheets/${info.slug}.pdf`)} target="_blank" rel="noreferrer">
            Project sheet (PDF)<span className="sr-only"> for {info.title}</span>
          </a>
          <button type="button" className={styles.action} onClick={copyLink}>
            {copied ? 'Copied' : 'Copy link'}
          </button>
          <span className="sr-only" role="status">
            {copied ? 'Link copied' : ''}
          </span>
        </div>

        {/* Demo video, screenshot and gallery (base path already added). No empty frame without any. */}
        <MediaGallery caseStudy={caseStudy} />

        {sections.map(({ key, title }) => {
          const text = caseStudy?.[key]
          const diagram = key === 'architecture' ? caseStudy?.diagram : undefined
          return (
            <section key={key} className={styles.section} aria-labelledby={`case-${key}`}>
              <h3 id={`case-${key}`} className={styles.sectionTitle}>
                {title}
              </h3>
              {text && <p className={styles.text}>{text}</p>}

              {/* diagram.src has the base path and no extension: the SVG matching the theme is picked here. */}
              {diagram && (
                <div className={styles.diagram}>
                  <FigurePlate scrollable labelledBy={`case-${key}`} media={{ ...diagram, src: `${diagram.src}-${mode}.svg` }} />
                </div>
              )}
            </section>
          )
        })}
      </div>
    </dialog>,
    document.body,
  )
}
