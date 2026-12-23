import type { Repo } from '../types.ts'
import styles from './ProjectCard.module.css'

// GitHub's colors for the languages that appear in the featured repos; others fall back to grey.
const languageColors: Record<string, string> = {
  'C++': '#f34b7d',
  Python: '#3572A5',
  'Jupyter Notebook': '#DA5B0B',
  HTML: '#e34c26',
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
}

/** "LLM_from_scratch_solo" -> "LLM from scratch solo", "Chatbots-" -> "Chatbots" */
function displayName(name: string) {
  return name.replace(/[_-]+/g, ' ').trim()
}

const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' })

export function ProjectCard({ repo }: { repo: Repo }) {
  return (
    <article className={styles.card}>
      <h3 className={styles.title}>
        <a href={repo.url} target="_blank" rel="noreferrer">
          {displayName(repo.name)}
        </a>
      </h3>
      <p className={styles.description}>{repo.description || 'No description yet.'}</p>

      {repo.topics.length > 0 && (
        <ul className={styles.topics}>
          {repo.topics.slice(0, 5).map((topic) => (
            <li key={topic}>{topic}</li>
          ))}
        </ul>
      )}

      <div className={styles.meta}>
        {repo.language && (
          <span className={styles.language}>
            <span
              className={styles.dot}
              style={{ background: languageColors[repo.language] ?? 'var(--muted)' }}
              aria-hidden
            />
            {repo.language}
          </span>
        )}
        {repo.stars > 0 && <span>★ {repo.stars}</span>}
        <span>Updated {dateFormat.format(new Date(repo.updatedAt))}</span>
      </div>

      <div className={styles.links}>
        <a href={repo.url} target="_blank" rel="noreferrer">
          Code →
        </a>
        {repo.homepage && (
          <a href={repo.homepage} target="_blank" rel="noreferrer">
            Live →
          </a>
        )}
      </div>
    </article>
  )
}
