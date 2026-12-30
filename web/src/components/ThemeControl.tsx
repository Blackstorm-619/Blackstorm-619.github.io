import type { ReactNode } from 'react'
import { useTheme } from '../hooks/useTheme.ts'
import type { ThemePref } from '../lib/theme.ts'
import styles from './ThemeControl.module.css'

const icon = (children: ReactNode) => (
  <svg
    className={styles.icon}
    viewBox="0 0 16 16"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
)

const options: { value: ThemePref; label: string; icon: ReactNode }[] = [
  {
    value: 'system',
    label: 'System',
    icon: icon(
      <>
        <rect x="2" y="3" width="12" height="8" rx="1" />
        <path d="M6 14h4M8 11v3" />
      </>,
    ),
  },
  {
    value: 'light',
    label: 'Light',
    icon: icon(
      <>
        <circle cx="8" cy="8" r="2.5" />
        <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M12.6 3.4l-1 1M4.4 11.6l-1 1" />
      </>,
    ),
  },
  {
    value: 'dark',
    label: 'Dark',
    icon: icon(<path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7z" />),
  },
]

/**
 * System / Light / Dark as a native radio group, styled as a segmented control. On narrow screens
 * the text is visually hidden and the icons remain (CSS).
 */
export function ThemeControl() {
  const { pref, setPref } = useTheme()
  return (
    <div role="radiogroup" aria-label="Theme" className={styles.group}>
      {options.map((option) => (
        <label key={option.value} className={styles.option}>
          <input
            type="radio"
            name="theme"
            value={option.value}
            checked={pref === option.value}
            onChange={() => setPref(option.value)}
            className={styles.input}
          />
          {option.icon}
          <span className={styles.text}>{option.label}</span>
        </label>
      ))}
    </div>
  )
}
