import type { Repo } from '../../../shared/types.ts'
import type { ProjectInfo } from '../lib/api.ts'
import styles from './ProjectPreview.module.css'

// GitHub's colours for the languages in the featured repos (data, not theme); others use the muted text colour.
const languageColors: Record<string, string> = {
  'C++': '#f34b7d',
  Python: '#3572A5',
  'Jupyter Notebook': '#DA5B0B',
  HTML: '#e34c26',
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
}

const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' })

interface Props {
  repo: Repo
  info: ProjectInfo
}

/**
 * Preview of a project (decisions/0020): the screenshot or GIF from `caseStudy.preview` when
 * the config has one, otherwise a terminal-style card built from the repo's own facts.
 */
export function ProjectPreview({ repo, info }: Props) {
  const image = info.caseStudy?.preview
  if (image) {
    return (
      <div className={styles.frame}>
        <img className={styles.image} src={image.src} alt={image.alt} loading="lazy" decoding="async" />
      </div>
    )
  }

  const stack = info.caseStudy?.stack ?? (repo.language ? [repo.language] : [])
  return (
    <div className={`${styles.frame} ${styles.terminal}`} aria-hidden="true">
      <div className={styles.bar}>
        <span className={styles.lights}>
          <span />
          <span />
          <span />
        </span>
        <span className={styles.path}>~/{repo.name}</span>
      </div>
      <div className={styles.body}>
        <p className={styles.command}>
          <span className={styles.prompt}>$</span> cat README
        </p>
        <p className={styles.output}>{info.title}</p>
        {stack.length > 0 && (
          <>
            <p className={styles.command}>
              <span className={styles.prompt}>$</span> stack
            </p>
            <p className={styles.tags}>
              {stack.map((tech) => (
                <span key={tech}>{tech}</span>
              ))}
            </p>
          </>
        )}
        <div className={styles.meta}>
          {repo.language && (
            <span>
              <span className={styles.dot} style={{ background: languageColors[repo.language] ?? 'var(--text-secondary)' }} />
              {repo.language}
            </span>
          )}
          {repo.stars > 0 && <span>★ {repo.stars}</span>}
          <span>updated {dateFormat.format(new Date(repo.updatedAt))}</span>
        </div>
      </div>
    </div>
  )
}
