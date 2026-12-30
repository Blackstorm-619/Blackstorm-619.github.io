// Shared theme state (decision 0027). One store, so every useTheme() instance sees the same preference
// and mode. DOM access is injected, so the node tests can drive it with fakes.
import { readThemePref, resolveTheme, saveThemePref } from './theme.ts'
import type { ThemeMode, ThemePref } from './theme.ts'

export interface ThemeStoreDeps {
  /** May throw or return null when storage is blocked. */
  getStorage: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
  systemDark: () => boolean
  apply: (mode: ThemeMode) => void
}

export interface ThemeStore {
  subscribe: (listener: () => void) => () => void
  getPref: () => ThemePref
  getMode: () => ThemeMode
  setPref: (pref: ThemePref) => void
  /** Call when the OS colour scheme changes; only matters in 'system' mode. */
  systemChanged: () => void
}

export function createThemeStore(deps: ThemeStoreDeps): ThemeStore {
  const safeStorage = () => {
    try {
      return deps.getStorage()
    } catch {
      return null
    }
  }
  // The preference lives here for the session, so a blocked storage still remembers the choice.
  let pref = readThemePref(safeStorage())
  let mode = resolveTheme(pref, deps.systemDark())
  const listeners = new Set<() => void>()

  function update(nextPref: ThemePref) {
    const nextMode = resolveTheme(nextPref, deps.systemDark())
    const changed = nextPref !== pref || nextMode !== mode
    pref = nextPref
    mode = nextMode
    deps.apply(mode)
    if (changed) listeners.forEach((l) => l())
  }

  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getPref: () => pref,
    getMode: () => mode,
    setPref(next) {
      saveThemePref(safeStorage(), next)
      update(next)
    },
    systemChanged() {
      if (pref === 'system') update('system')
    },
  }
}
