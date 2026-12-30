import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseProjectHash, projectLink } from '../src/lib/projectLinks.ts'

const slugs = ['motiverse-video-query', 'gpt2-from-scratch', 'feedrank', 'pathfinding-visualizer', 'ap-market']

test('parseProjectHash matches a known slug exactly', () => {
  assert.equal(parseProjectHash('#feedrank', slugs), 'feedrank')
  assert.equal(parseProjectHash('#FeedRank', slugs), null)
  assert.equal(parseProjectHash('#projects', slugs), null)
  assert.equal(parseProjectHash('', slugs), null)
  assert.equal(parseProjectHash('#feedrank?x', slugs), null)
})

test('projectLink joins origin, base and slug', () => {
  assert.equal(projectLink('https://blackstorm-619.github.io', '/', 'feedrank'), 'https://blackstorm-619.github.io/#feedrank')
  assert.equal(projectLink('http://localhost:4173', '/test/', 'ap-market'), 'http://localhost:4173/test/#ap-market')
})
