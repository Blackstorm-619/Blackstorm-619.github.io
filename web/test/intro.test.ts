import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shouldShowIntro } from '../src/lib/intro.ts'

test('no intro by default', () => {
  assert.equal(shouldShowIntro('', false), false)
})

test('?intro=1 shows the intro', () => {
  assert.equal(shouldShowIntro('?intro=1', false), true)
})

test('reduced motion skips the intro', () => {
  assert.equal(shouldShowIntro('?intro=1', true), false)
})

test('other values do not show it', () => {
  assert.equal(shouldShowIntro('?intro=0', false), false)
})
