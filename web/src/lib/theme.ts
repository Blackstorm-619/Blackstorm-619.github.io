// Theme preference and the data-theme attribute (decision 0027). Kept free of module-level DOM access so
// the node tests can import it.
export type ThemePref = 'system' | 'light' | 'dark'
export type ThemeMode = 'light' | 'dark'

export const THEME_KEY = 'theme'

/** Stored preference, or 'system' when missing, invalid or the storage is blocked. */
export function readThemePref(storage: Pick<Storage, 'getItem'> | null): ThemePref {
  try {
    const value = storage?.getItem(THEME_KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

/** 'system' removes the key; a blocked storage is ignored (the choice then lasts for the session only). */
export function saveThemePref(storage: Pick<Storage, 'setItem' | 'removeItem'> | null, pref: ThemePref): void {
  try {
    if (pref === 'system') storage?.removeItem(THEME_KEY)
    else storage?.setItem(THEME_KEY, pref)
  } catch {
    // Storage blocked (private mode, strict settings).
  }
}

export function resolveTheme(pref: ThemePref, systemDark: boolean): ThemeMode {
  if (pref === 'system') return systemDark ? 'dark' : 'light'
  return pref
}

/** Sets data-theme and color-scheme on the root, and the browser UI colour from the new --paper. */
export function applyTheme(mode: ThemeMode, root: HTMLElement = document.documentElement): void {
  root.dataset.theme = mode
  root.style.colorScheme = mode
  const paper = getComputedStyle(root).getPropertyValue('--paper').trim()
  if (paper) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', paper)
}
