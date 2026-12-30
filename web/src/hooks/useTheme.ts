import { useSyncExternalStore } from 'react'
import { applyTheme } from '../lib/theme.ts'
import type { ThemeMode, ThemePref } from '../lib/theme.ts'
import { createThemeStore } from '../lib/themeStore.ts'
import type { ThemeStore } from '../lib/themeStore.ts'

const DARK_QUERY = '(prefers-color-scheme: dark)'

let store: ThemeStore | undefined

// Created on first use: one store and one matchMedia listener for the whole page.
function getStore(): ThemeStore {
  if (!store) {
    const query = window.matchMedia(DARK_QUERY)
    store = createThemeStore({
      getStorage: () => window.localStorage, // the getter itself throws when storage is blocked
      systemDark: () => query.matches,
      apply: applyTheme,
    })
    query.addEventListener('change', () => store?.systemChanged())
  }
  return store
}

const subscribe = (onChange: () => void) => getStore().subscribe(onChange)

/** Current theme: `mode` is what is shown (also for canvas and diagram code), `pref` is the user's choice. */
export function useTheme(): { mode: ThemeMode; pref: ThemePref; setPref: (pref: ThemePref) => void } {
  const mode = useSyncExternalStore(subscribe, () => getStore().getMode(), () => 'light' as ThemeMode)
  const pref = useSyncExternalStore(subscribe, () => getStore().getPref(), () => 'system' as ThemePref)
  return { mode, pref, setPref: (next) => getStore().setPref(next) }
}
