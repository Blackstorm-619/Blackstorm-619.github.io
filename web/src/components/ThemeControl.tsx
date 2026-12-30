import { useTheme } from '../hooks/useTheme.ts'
import styles from './ThemeControl.module.css'

/**
 * Light/dark toggle (decision 0027, note of 2026-12-30): one button showing the theme it switches to, a moon in
 * light mode and a sun in dark mode. Until it's pressed the page follows the system setting (pref "system");
 * pressing it saves an explicit light or dark choice. Both icons stay in the DOM so the swap can cross-fade.
 */
export function ThemeControl() {
  const { mode, setPref } = useTheme()
  const dark = mode === 'dark'
  return (
    <button
      type="button"
      className={styles.toggle}
      aria-label="Dark theme"
      aria-pressed={dark}
      data-mode={mode}
      onClick={() => setPref(dark ? 'light' : 'dark')}
    >
      <svg className={`${styles.icon} ${styles.moon}`} viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7z" />
      </svg>
      <svg className={`${styles.icon} ${styles.sun}`} viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="2.75" />
        <path d="M8 1.25v1.5M8 13.25v1.5M1.25 8h1.5M13.25 8h1.5M3.2 3.2l1.05 1.05M11.75 11.75l1.05 1.05M12.8 3.2l-1.05 1.05M4.25 11.75L3.2 12.8" />
      </svg>
    </button>
  )
}
