import { useEffect, useState } from 'react'
import type { Repo } from '../../../shared/types.ts'
import { getRepos } from '../lib/api.ts'
import { ProjectCard } from './ProjectCard.tsx'
import styles from './Projects.module.css'

export function Projects() {
  const [repos, setRepos] = useState<Repo[] | null>(null)
  const [error, setError] = useState(false)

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
        <ul className={styles.grid}>
          {repos.map((repo) => (
            <li key={repo.name}>
              <ProjectCard repo={repo} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
