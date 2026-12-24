import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import type { Repo } from '../../../shared/types.ts'
import { getProjectInfo, getRepos } from '../lib/api.ts'
import { prefersReducedMotion } from '../lib/motion.ts'
import { CaseStudyDrawer } from './CaseStudyDrawer.tsx'
import { ProjectPreview } from './ProjectPreview.tsx'
import styles from './Projects.module.css'

const FINE_HOVER_QUERY = '(hover: hover) and (pointer: fine)'
const PREVIEW_GAP = 28 // px between the cursor and the floating preview
const EDGE = 16 // px kept clear of the viewport edges

/**
 * Projects (milestone 7): an index of rows. Every row opens its case-study drawer, and has its
 * own GitHub link. With a mouse, hovering a row shifts it, highlights its tags and shows a
 * floating preview next to the cursor; keyboard focus gets the same shift and highlight, and
 * touch gets plain rows (no preview).
 */
export function Projects() {
  const [repos, setRepos] = useState<Repo[] | null>(null)
  const [error, setError] = useState(false)
  const [openName, setOpenName] = useState<string | null>(null)
  // Floating preview: which repo it shows (kept while fading out) and whether it's visible.
  const [previewName, setPreviewName] = useState<string | null>(null)
  const [previewVisible, setPreviewVisible] = useState(false)

  const previewRef = useRef<HTMLDivElement>(null)
  // Pointer position and the preview's size, read once per shown preview (not per frame).
  const tracking = useRef({ x: 0, y: 0, frame: 0, width: 0, height: 0, visible: false })

  useEffect(() => {
    // Abort on unmount (and on StrictMode's dev re-run) so a late response can't overwrite state.
    const controller = new AbortController()
    getRepos(controller.signal)
      .then(setRepos)
      .catch(() => {
        if (!controller.signal.aborted) setError(true)
      })
    return () => controller.abort()
  }, [])

  // Measure the preview when its content changes (one layout read), then place it before paint.
  useLayoutEffect(() => {
    const preview = previewRef.current
    if (!preview || !previewName) return
    tracking.current.width = preview.offsetWidth
    tracking.current.height = preview.offsetHeight
    placePreview()
  }, [previewName])

  useEffect(() => () => cancelAnimationFrame(tracking.current.frame), [])

  // A wheel scroll moves rows under a still cursor, so the preview would show the wrong repo:
  // hide it while scrolling; the next pointer move over a row (onListMove) shows it again.
  useEffect(() => {
    if (!previewVisible) return
    const onScroll = () => {
      tracking.current.visible = false
      setPreviewVisible(false)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [previewVisible])

  /** Writes the preview's position: right of the cursor, or left of it near the right edge. */
  function placePreview() {
    const t = tracking.current
    t.frame = 0
    const preview = previewRef.current
    if (!preview) return
    let x = t.x + PREVIEW_GAP
    if (x + t.width > window.innerWidth - EDGE) x = t.x - PREVIEW_GAP - t.width
    const y = Math.min(Math.max(t.y - t.height / 2, EDGE), window.innerHeight - t.height - EDGE)
    preview.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`
  }

  const canFloat = () => matchMedia(FINE_HOVER_QUERY).matches && !prefersReducedMotion()

  const onRowEnter = (name: string) => (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || !canFloat()) return
    tracking.current.x = event.clientX
    tracking.current.y = event.clientY
    tracking.current.visible = true
    placePreview() // same repo as last time: the layout effect won't rerun, so move it now
    setPreviewName(name)
    setPreviewVisible(true)
  }

  const onListMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    const t = tracking.current
    t.x = event.clientX
    t.y = event.clientY
    if (!t.visible) {
      // Hidden by a scroll (or a drawer close) while the cursor stayed on a row: show that row's preview again.
      const row = (event.target as Element).closest<HTMLElement>('[data-repo]')
      if (!row?.dataset.repo || !canFloat()) return
      t.visible = true
      placePreview()
      setPreviewName(row.dataset.repo)
      setPreviewVisible(true)
      return
    }
    if (!t.frame) t.frame = requestAnimationFrame(placePreview)
  }

  const hidePreview = () => {
    tracking.current.visible = false
    setPreviewVisible(false)
  }

  const previewRepo = repos?.find((r) => r.name === previewName)
  const openRepo = repos?.find((r) => r.name === openName)
  const openInfo = openRepo ? getProjectInfo(openRepo.name) : null

  return (
    <section id="projects" className="container section">
      <h2 className="section-title">Projects</h2>
      {error && (
        <p className={styles.status} role="alert">
          Couldn't load projects right now.
        </p>
      )}
      {!error && repos === null && (
        <p className={styles.status} role="status">
          Loading…
        </p>
      )}
      {repos?.length === 0 && <p className={styles.status}>No projects to show yet.</p>}

      {repos && repos.length > 0 && (
        <ol className={styles.list} onPointerMove={onListMove} onPointerLeave={hidePreview}>
          {repos.map((repo, index) => {
            const info = getProjectInfo(repo.name)
            const tags = info.caseStudy?.stack ?? (repo.language ? [repo.language] : [])
            return (
              <li key={repo.name} className={styles.item} data-repo={repo.name} onPointerEnter={onRowEnter(repo.name)}>
                <div className={styles.shift}>
                  <span className={styles.index} aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className={styles.main}>
                    <h3 className={styles.title}>
                      <button
                        type="button"
                        className={styles.stretch}
                        aria-haspopup="dialog"
                        onClick={() => {
                          hidePreview()
                          setOpenName(repo.name)
                        }}
                      >
                        <span className={styles.label}>{info.title}</span>
                        <span className="sr-only">: open the case study</span>
                      </button>
                    </h3>
                    {repo.description && <p className={styles.description}>{repo.description}</p>}
                  </div>
                  {tags.length > 0 && (
                    <ul className={styles.tags} aria-label="Tech stack">
                      {tags.map((tech) => (
                        <li key={tech}>{tech}</li>
                      ))}
                    </ul>
                  )}
                  {/* Sits above the row-wide button (z-index), so it opens GitHub, not the drawer. */}
                  <a
                    className={styles.action}
                    href={repo.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(event) => event.stopPropagation()}
                  >
                    GitHub<span className="sr-only">: {info.title} code (opens in a new tab)</span>{' '}
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {/* Floating preview (mouse only), in <body> so no Reveal transform offsets it. The box is always
          mounted (at opacity 0) once the list exists, so even the first hover fades in. */}
      {repos &&
        repos.length > 0 &&
        createPortal(
          <div
            ref={previewRef}
            className={styles.floating}
            data-visible={previewVisible ? '' : undefined}
            aria-hidden="true"
          >
            {previewRepo && <ProjectPreview repo={previewRepo} info={getProjectInfo(previewRepo.name)} />}
          </div>,
          document.body,
        )}

      {openRepo && openInfo && <CaseStudyDrawer repo={openRepo} info={openInfo} onClose={() => setOpenName(null)} />}
    </section>
  )
}
