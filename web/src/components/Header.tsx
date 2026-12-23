import styles from './Header.module.css'

const links = [
  { href: '#projects', label: 'Projects' },
  { href: '#about', label: 'About' },
  { href: '#contact', label: 'Contact' },
]

export function Header({ name }: { name: string }) {
  return (
    <header className={styles.header}>
      <nav className={`container ${styles.nav}`}>
        <a href="#top" className={styles.brand}>
          {name}
        </a>
        <ul className={styles.links}>
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href}>{link.label}</a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
