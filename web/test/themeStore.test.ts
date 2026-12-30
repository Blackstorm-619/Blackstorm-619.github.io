import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createThemeStore } from '../src/lib/themeStore.ts'
import type { ThemeMode } from '../src/lib/theme.ts'

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial }
  return {
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => void (data[k] = v),
    removeItem: (k: string) => void delete data[k],
  }
}

function setup(opts: { storage?: ReturnType<typeof memoryStorage> | null; blocked?: boolean; dark?: boolean } = {}) {
  const system = { dark: opts.dark ?? false }
  const applied: ThemeMode[] = []
  const store = createThemeStore({
    getStorage: () => {
      if (opts.blocked) throw new Error('blocked')
      return opts.storage ?? null
    },
    systemDark: () => system.dark,
    apply: (m) => applied.push(m),
  })
  return { store, system, applied }
}

test('two subscribers see the same pref and mode after setPref', () => {
  const { store } = setup({ storage: memoryStorage() })
  const seenA: string[] = []
  const seenB: string[] = []
  store.subscribe(() => seenA.push(`${store.getPref()}/${store.getMode()}`))
  store.subscribe(() => seenB.push(`${store.getPref()}/${store.getMode()}`))
  store.setPref('dark')
  assert.deepEqual(seenA, ['dark/dark'])
  assert.deepEqual(seenB, ['dark/dark'])
})

test('an OS change does not override an explicit choice', () => {
  const { store, system } = setup({ storage: memoryStorage() })
  store.setPref('light')
  system.dark = true
  store.systemChanged()
  assert.equal(store.getMode(), 'light')
})

test('an OS change updates the mode in system mode', () => {
  const { store, system, applied } = setup({ storage: memoryStorage() })
  system.dark = true
  store.systemChanged()
  assert.equal(store.getMode(), 'dark')
  assert.equal(applied.at(-1), 'dark')
})

test('with blocked storage the choice is kept for the session', () => {
  const { store, system } = setup({ blocked: true })
  assert.equal(store.getPref(), 'system')
  store.setPref('dark')
  assert.equal(store.getPref(), 'dark')
  system.dark = false
  store.systemChanged()
  assert.equal(store.getPref(), 'dark')
  assert.equal(store.getMode(), 'dark')
})

test('stored preference is read at creation and system removes it', () => {
  const storage = memoryStorage({ theme: 'dark' })
  const { store } = setup({ storage })
  assert.equal(store.getMode(), 'dark')
  store.setPref('system')
  assert.equal(storage.getItem('theme'), null)
})

test('unsubscribe stops notifications', () => {
  const { store } = setup({ storage: memoryStorage() })
  let n = 0
  const off = store.subscribe(() => n++)
  off()
  store.setPref('dark')
  assert.equal(n, 0)
})
