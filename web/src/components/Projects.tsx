import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import type { Repo } from '../../../shared/types.ts'
import { getInitialRepos, getProjectInfo, getProjectSlugs, getRepos } from '../lib/api.ts'
import { prefersReducedMotion } from '../lib/motion.ts'
import { parseProjectHash } from '../lib/projectLinks.ts'
import { CaseStudyDrawer } from './CaseStudyDrawer.tsx'
import { FigurePlate } from './FigurePlate.tsx'
import styles from './Projects.module.css'

const FINE_HOVER_QUERY = '(hover: hover) and (pointer: fine)'
const PREVIEW_GAP = 28 // px between the cursor and the floating plate
const EDGE = 16 // px kept clear of the viewport edges

/**
 * Projects (spec 7.3): an index of rows, each with its pencil result, description, stack and a GitHub
 * link. Every row opens its case-study drawer, and the drawer has a #slug link (the hash follows it
 * with replaceState, so Back never walks through drawers). With a mouse, hovering a row fades in its
 * figure plate next to the cursor; touch gets plain rows.
 */
export function Projects() {
  const [repos, setRepos] = useState<Repo[] | null>(getInitialRepos)
  const [error, setError] = useState(false)
  // The open project's slug. A slug from the URL hash stays here until the repo list has loaded
  // (it may come from a slow fetch), and the drawer opens as soon as the repos arrive.
  const [openSlug, setOpenSlug] = useState<string | null>(() => parseProjectHash(window.location.hash, getProjectSlugs()))
  // True while the open slug came from the URL: the page then scrolls to the section once.
  const scrollPending = useRef(openSlug !== null)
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

  // The page renders client-side, so the browser's own jump to #projects has already missed: do it here.
  useEffect(() => {
    if (window.location.hash === '#projects') document.getElementById('projects')?.scrollIntoView({ behavior: 'instant' })
  }, [])

  useEffect(() => {
    const onHashChange = () => {
      const slug = parseProjectHash(window.location.hash, getProjectSlugs())
      if (slug) {
        scrollPending.current = true
        setOpenSlug(slug)
      }
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const openRepo = repos?.find((r) => getProjectInfo(r.name).slug === openSlug)

  // Once the drawer's repo is known, bring the section into view (only for links from the URL).
  useEffect(() => {
    if (!openRepo || !scrollPending.current) return
    scrollPending.current = false
    document.getElementById('projects')?.scrollIntoView({ behavior: 'instant' })
  }, [openRepo])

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
      // Keyboard focus scrolls the row into view: keep its plate, following the row.
      const focused = document.activeElement
      const row = focused?.matches(':focus-visible') ? focused.closest<HTMLElement>('[data-repo]') : null
      if (row) {
        if (row.dataset.repo === previewName) {
          const rect = row.getBoundingClientRect()
          tracking.current.x = rect.left + rect.width / 2
          tracking.current.y = rect.top + rect.height / 2
          placePreview()
          return
        }
      }
      tracking.current.visible = false
      setPreviewVisible(false)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [previewVisible, previewName])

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

  // Keyboard focus on a row's button or link shows its plate too (pointer devices only, spec 7.3).
  const onRowFocus = (name: string) => (event: FocusEvent<HTMLElement>) => {
    if (!event.target.matches(':focus-visible') || !canFloat()) return
    const rect = event.currentTarget.getBoundingClientRect()
    tracking.current.x = rect.left + rect.width / 2
    tracking.current.y = rect.top + rect.height / 2
    tracking.current.visible = true
    placePreview()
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

  const openInfo = openRepo ? getProjectInfo(openRepo.name) : null

  const openDrawer = (repo: Repo) => {
    hidePreview()
    history.replaceState(null, '', '#' + getProjectInfo(repo.name).slug)
    setOpenSlug(getProjectInfo(repo.name).slug)
  }
  const closeDrawer = () => {
    history.replaceState(null, '', '#projects')
    setOpenSlug(null)
  }

  return (
    <section id="projects" className="container section">
      <h2>Projects</h2>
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
          {repos.map((repo) => {
            const info = getProjectInfo(repo.name)
            const stack = info.caseStudy?.stack ?? (repo.language ? [repo.language] : [])
            return (
              <li key={repo.name} className={styles.item} data-repo={repo.name} onPointerEnter={onRowEnter(repo.name)} onFocus={onRowFocus(repo.name)} onBlur={hidePreview}>
                <div className={styles.row}>
                  <div className={styles.main}>
                    <h3 className={styles.title}>
                      <button
                        type="button"
                        className={styles.stretch}
                        aria-haspopup="dialog"
                        onClick={() => openDrawer(repo)}
                      >
                        <span className={styles.label}>{info.title}</span>
                        <span className="sr-only">: open the case study</span>
                      </button>
                    </h3>
                    {info.result && <p className={styles.result}>{info.result}</p>}
                    {repo.description && <p className={styles.description}>{repo.description}</p>}
                    {stack.length > 0 && <p className={styles.stack}>{stack.join(', ')}</p>}
                  </div>
                  <div className={styles.actions}>
                    {/* Opens the same drawer as the title: a visible cue that rows have details. */}
                    <button
                      type="button"
                      className={styles.action}
                      aria-haspopup="dialog"
                      onClick={() => openDrawer(repo)}
                    >
                      Details<span className="sr-only"> about {info.title}</span>
                    </button>
                    {/* Sits above the row-wide button (z-index), so it opens GitHub, not the drawer. */}
                    <a
                      className={styles.action}
                      href={repo.url}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(event) => event.stopPropagation()}
                    >
                      GitHub<span className="sr-only">: {info.title} code (opens in a new tab)</span>
                    </a>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {/* Floating plates (mouse only), in <body> so no ancestor transform offsets them. All plates are
          stacked, so changing project cross-fades them (opacity, 240ms). */}
      {repos &&
        repos.length > 0 &&
        createPortal(
          <div
            ref={previewRef}
            className={styles.floating}
            data-visible={previewVisible ? '' : undefined}
            aria-hidden="true"
          >
            {repos.map((repo) => {
              const preview = getProjectInfo(repo.name).caseStudy?.preview
              return (
                preview && (
                  <div key={repo.name} className={styles.plate} data-active={repo.name === previewName ? '' : undefined}>
                    <FigurePlate media={preview} decorative />
                  </div>
                )
              )
            })}
          </div>,
          document.body,
        )}

      {openRepo && openInfo && <CaseStudyDrawer key={openRepo.name} repo={openRepo} info={openInfo} onClose={closeDrawer} />}
    </section>
  )
}
