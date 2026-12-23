import type { Repo } from '../../../shared/types.ts'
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
  const title = displayName(repo.name)
  return (
    <article className={styles.card}>
      <h3 className={styles.title}>
        <a href={repo.url} target="_blank" rel="noreferrer">
          {title}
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
        {repo.stars > 0 && (
          <span>
            <span aria-hidden="true">★</span> {repo.stars}
            <span className="sr-only"> {repo.stars === 1 ? 'star' : 'stars'}</span>
          </span>
        )}
        <span>Updated {dateFormat.format(new Date(repo.updatedAt))}</span>
      </div>

      <div className={styles.links}>
        {/* Every card has the same visible link text, so hidden text adds the project name.
            The accessible name still starts with the visible word ("Code", "Live"): WCAG 2.5.3. */}
        <a href={repo.url} target="_blank" rel="noreferrer">
          Code<span className="sr-only"> for {title} on GitHub</span> <span aria-hidden="true">→</span>
        </a>
        {repo.homepage && (
          <a href={repo.homepage} target="_blank" rel="noreferrer">
            Live<span className="sr-only"> site for {title}</span> <span aria-hidden="true">→</span>
          </a>
        )}
      </div>
    </article>
  )
}
