import type { PortfolioConfig } from '../../../shared/types.ts'
import styles from './Hero.module.css'

type Props = { profile: Pick<PortfolioConfig, 'name' | 'title' | 'tagline' | 'githubUser' | 'resumeUrl'> }

export function Hero({ profile }: Props) {
  return (
    <section id="top" className={`container ${styles.hero}`}>
      <p className={styles.eyebrow}>{profile.title}</p>
      <h1 className={styles.name}>{profile.name}</h1>
      <p className={styles.tagline}>{profile.tagline}</p>
      <div className={styles.actions}>
        <a className="button button-primary" href="#projects">
          View projects
        </a>
        <a
          className="button button-secondary"
          href={`https://github.com/${profile.githubUser}`}
          target="_blank"
          rel="noreferrer"
        >
          GitHub
        </a>
        {profile.resumeUrl && (
          <a className="button button-secondary" href={profile.resumeUrl} target="_blank" rel="noreferrer">
            Resume
          </a>
        )}
      </div>
    </section>
  )
}
