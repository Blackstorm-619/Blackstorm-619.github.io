import type { PortfolioConfig } from '../../../shared/types.ts'
import styles from './About.module.css'

type Props = Pick<PortfolioConfig, 'skills'> & { paragraphs: PortfolioConfig['about'] }

export function About({ paragraphs, skills }: Props) {
  return (
    <section id="about" className="container section">
      <h2>About</h2>
      <div className={styles.layout}>
        <div className={`prose ${styles.bio}`}>
          {paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
        <dl className={styles.skills}>
          {skills.map((group) => (
            <div key={group.group} className={styles.group}>
              <dt>{group.group}</dt>
              <dd>{group.items.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
