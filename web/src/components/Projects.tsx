import { useEffect, useState } from 'react'
import { getRepos } from '../lib/api.ts'
import type { Repo } from '../types.ts'
import { ProjectCard } from './ProjectCard.tsx'
import styles from './Projects.module.css'

export function Projects() {
  // getRepos() is async so that Phase 3 can fetch from /api without changing this component.
  const [repos, setRepos] = useState<Repo[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    getRepos()
      .then(setRepos)
      .catch(() => setError(true))
  }, [])

  return (
    <section id="projects" className="container section">
      <h2 className="section-title">Projects</h2>
      {error && <p className={styles.status}>Couldn't load projects right now.</p>}
      {!error && repos === null && <p className={styles.status}>Loading…</p>}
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
