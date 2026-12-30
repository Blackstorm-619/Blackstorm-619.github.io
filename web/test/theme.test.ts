import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readThemePref, resolveTheme, saveThemePref } from '../src/lib/theme.ts'

test('readThemePref falls back to system', () => {
  assert.equal(readThemePref(null), 'system')
  assert.equal(readThemePref({ getItem: () => null }), 'system')
  assert.equal(readThemePref({ getItem: () => 'blue' }), 'system')
  assert.equal(
    readThemePref({
      getItem: () => {
        throw new Error('blocked')
      },
    }),
    'system',
  )
})

test('readThemePref returns a stored valid value', () => {
  assert.equal(readThemePref({ getItem: (k) => (k === 'theme' ? 'dark' : null) }), 'dark')
})

test('resolveTheme follows the system only for the system pref', () => {
  assert.equal(resolveTheme('system', true), 'dark')
  assert.equal(resolveTheme('system', false), 'light')
  assert.equal(resolveTheme('light', true), 'light')
  assert.equal(resolveTheme('dark', false), 'dark')
})

test('saveThemePref removes the key for system and sets it otherwise', () => {
  const calls: string[][] = []
  const storage = {
    setItem: (k: string, v: string) => calls.push(['set', k, v]),
    removeItem: (k: string) => calls.push(['remove', k]),
  }
  saveThemePref(storage, 'system')
  saveThemePref(storage, 'dark')
  assert.deepEqual(calls, [['remove', 'theme'], ['set', 'theme', 'dark']])
})

test('saveThemePref tolerates blocked or missing storage', () => {
  const boom = () => {
    throw new Error('blocked')
  }
  assert.doesNotThrow(() => saveThemePref({ setItem: boom, removeItem: boom }, 'dark'))
  assert.doesNotThrow(() => saveThemePref({ setItem: boom, removeItem: boom }, 'system'))
  assert.doesNotThrow(() => saveThemePref(null, 'light'))
})
