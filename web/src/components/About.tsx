import type { PortfolioConfig } from '../../../shared/types.ts'
import styles from './About.module.css'

type Props = Pick<PortfolioConfig, 'skills'> & { paragraphs: PortfolioConfig['about'] }

export function About({ paragraphs, skills }: Props) {
  return (
    <section id="about" className="container section">
      <h2 className="section-title">About</h2>
      <div className={styles.layout}>
        <div className={`prose ${styles.bio}`}>
          {paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
        <div className={styles.skills}>
          {skills.map((group) => (
            <div key={group.group}>
              <h3 className={styles.groupTitle}>{group.group}</h3>
              <ul className="tag-list">
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
