import type { PortfolioConfig } from '../../../shared/types.ts'
import styles from './Hero.module.css'

type Props = {
  profile: Pick<PortfolioConfig, 'name' | 'title' | 'tagline' | 'heroLines' | 'resumeUrl'>
}

/** Name, two supporting lines and one action, on the drawing grid (spec 7.2). */
export function Hero({ profile }: Props) {
  const lines = profile.heroLines ?? [profile.title, profile.tagline]
  // resumeUrl already carries the deploy's base path (getProfile in lib/api.ts).
  return (
    <section id="top" className={styles.hero}>
      <div className={`container ${styles.content}`}>
        <h1 className={styles.name}>{profile.name}</h1>
        <div className={styles.lines}>
          {lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        {profile.resumeUrl && (
          <a className="button button-primary" href={profile.resumeUrl} target="_blank" rel="noreferrer">
            Download résumé
          </a>
        )}
      </div>
    </section>
  )
}
