import type { CSSProperties } from 'react'
import type { PortfolioConfig } from '../../../shared/types.ts'
import styles from './Hero.module.css'

type Props = {
  profile: Pick<PortfolioConfig, 'name' | 'title' | 'tagline' | 'githubUser' | 'resumeUrl' | 'skills'>
}

const SKILLS_SHOWN = 8

/** Staggers the hero's lines when its Reveal wrapper reveals (styles: .line in Hero.module.css). */
const line = (index: number) => ({ '--line': index }) as CSSProperties

export function Hero({ profile }: Props) {
  // The first few skills across all groups, in config order.
  const skills = profile.skills.flatMap((group) => group.items).slice(0, SKILLS_SHOWN)

  return (
    <section id="top" className={`container ${styles.hero}`}>
      <div className={styles.backdrop} aria-hidden="true" />
      <p className={`${styles.eyebrow} ${styles.line}`} style={line(0)}>
        {profile.title}
      </p>
      <h1 className={`${styles.name} ${styles.line}`} style={line(1)}>
        {profile.name}
        <span className={styles.dot} aria-hidden="true">
          .
        </span>
      </h1>
      <p className={`${styles.tagline} ${styles.line}`} style={line(2)}>
        {profile.tagline}
      </p>
      <div className={`${styles.actions} ${styles.line}`} style={line(3)}>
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
      {skills.length > 0 && (
        <ul className={`tag-list ${styles.skills} ${styles.line}`} style={line(4)} aria-label="Skills">
          {skills.map((skill) => (
            <li key={skill}>{skill}</li>
          ))}
        </ul>
      )}
    </section>
  )
}
