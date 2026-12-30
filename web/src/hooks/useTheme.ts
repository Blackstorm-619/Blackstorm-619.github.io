import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { applyTheme, readThemePref, resolveTheme, saveThemePref } from '../lib/theme.ts'
import type { ThemeMode, ThemePref } from '../lib/theme.ts'

const DARK_QUERY = '(prefers-color-scheme: dark)'

// Reading window.localStorage itself can throw when storage is blocked.
function getStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function subscribeMode(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}

function getMode(): ThemeMode {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

/** Current theme: `mode` is what is shown (also for canvas and diagram code), `pref` is the user's choice. */
export function useTheme(): { mode: ThemeMode; pref: ThemePref; setPref: (pref: ThemePref) => void } {
  const mode = useSyncExternalStore(subscribeMode, getMode, () => 'light' as ThemeMode)
  const [pref, setPrefState] = useState<ThemePref>(() => readThemePref(getStorage()))

  // In 'system' mode, follow the OS setting live.
  useEffect(() => {
    if (pref !== 'system') return
    const query = window.matchMedia(DARK_QUERY)
    const sync = () => applyTheme(resolveTheme('system', query.matches))
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [pref])

  const setPref = useCallback((next: ThemePref) => {
    saveThemePref(getStorage(), next)
    setPrefState(next)
    applyTheme(resolveTheme(next, window.matchMedia(DARK_QUERY).matches))
  }, [])

  return { mode, pref, setPref }
}
