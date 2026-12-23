import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Repo, ReposResponse } from '../../shared/types.ts'
import { buildApp, type AppOptions } from '../src/app.ts'
import type { ReposCacheEntry, ReposCacheStore } from '../src/routes/repos.ts'
import { createMemoryStore } from '../src/store.ts'

const sampleRepo: Repo = {
  name: 'feedrank',
  description: 'Feed ranking',
  language: 'C++',
  stars: 1,
  topics: [],
  homepage: null,
  url: 'https://github.com/Blackstorm-619/feedrank',
  updatedAt: '2026-07-15T00:00:00Z',
}

async function makeApp(overrides: Partial<AppOptions> = {}) {
  const store = createMemoryStore()
  const app = await buildApp({ fetchRepos: async () => [sampleRepo], reposTtlMs: 60_000, store, ...overrides })
  return { app, store }
}

const validMessage = { name: 'Ada', email: 'ada@example.com', message: 'Hello, I liked your LLM project!' }

describe('GET /api/health', () => {
  it('returns ok', async () => {
    const { app } = await makeApp()
    const res = await app.inject({ method: 'GET', url: '/api/health' })
    assert.equal(res.statusCode, 200)
    assert.deepEqual(res.json(), { status: 'ok' })
  })
})

describe('GET /api/repos', () => {
  it('serves repos from GitHub and caches them', async () => {
    let calls = 0
    const { app } = await makeApp({ fetchRepos: async () => (calls++, [sampleRepo]) })
    const first = await app.inject({ method: 'GET', url: '/api/repos' })
    const second = await app.inject({ method: 'GET', url: '/api/repos' })
    assert.equal(first.statusCode, 200)
    const body = first.json<ReposResponse>()
    assert.equal(body.source, 'github')
    assert.deepEqual(body.repos, [sampleRepo])
    assert.equal(second.statusCode, 200)
    assert.equal(calls, 1, 'second request is served from cache')
  })

  it('shares one GitHub fetch between concurrent requests', async () => {
    let calls = 0
    const { app } = await makeApp({
      fetchRepos: async () => {
        calls++
        await new Promise((r) => setTimeout(r, 20))
        return [sampleRepo]
      },
    })
    await Promise.all([1, 2, 3].map(() => app.inject({ method: 'GET', url: '/api/repos' })))
    assert.equal(calls, 1)
  })

  it('serves the last good copy as stale when GitHub fails, without retrying immediately', async () => {
    let time = 0
    let calls = 0
    let fail = false
    const { app } = await makeApp({
      now: () => time,
      reposTtlMs: 1000,
      fetchRepos: async () => {
        calls++
        if (fail) throw new Error('GitHub down')
        return [sampleRepo]
      },
    })
    await app.inject({ method: 'GET', url: '/api/repos' })
    fail = true
    time = 5000 // cache expired
    const stale = await app.inject({ method: 'GET', url: '/api/repos' })
    assert.equal(stale.statusCode, 200)
    assert.equal(stale.json<ReposResponse>().source, 'stale')
    assert.equal(stale.headers['cache-control'], 'no-store')
    await app.inject({ method: 'GET', url: '/api/repos' })
    assert.equal(calls, 2, 'no retry within the failure back-off window')
  })

  it('returns 503 when GitHub fails and nothing is cached', async () => {
    const { app } = await makeApp({
      fetchRepos: async () => {
        throw new Error('GitHub down')
      },
    })
    const res = await app.inject({ method: 'GET', url: '/api/repos' })
    assert.equal(res.statusCode, 503)
    assert.ok(res.json<{ error: string }>().error)
  })
})

describe('GET /api/repos with a persisted cache', () => {
  function memoryCache(initial: ReposCacheEntry | null = null) {
    const saved: ReposCacheEntry[] = []
    const cache: ReposCacheStore & { saved: ReposCacheEntry[] } = {
      saved,
      async load() {
        return initial
      },
      async save(entry) {
        saved.push(entry)
      },
    }
    return cache
  }
  const githubDown = async (): Promise<Repo[]> => {
    throw new Error('GitHub down')
  }

  it('serves a fresh saved copy after a restart without calling GitHub', async () => {
    let calls = 0
    const { app } = await makeApp({
      now: () => 10_000,
      reposTtlMs: 60_000,
      reposCache: memoryCache({ repos: [sampleRepo], fetchedAt: 5_000 }),
      fetchRepos: async () => (calls++, []),
    })
    const res = await app.inject({ method: 'GET', url: '/api/repos' })
    assert.equal(res.json<ReposResponse>().source, 'github')
    assert.deepEqual(res.json<ReposResponse>().repos, [sampleRepo])
    assert.equal(calls, 0)
  })

  it('serves an expired saved copy as stale when GitHub is down, instead of 503', async () => {
    const { app } = await makeApp({
      now: () => 999_999,
      reposTtlMs: 1000,
      reposCache: memoryCache({ repos: [sampleRepo], fetchedAt: 0 }),
      fetchRepos: githubDown,
    })
    const res = await app.inject({ method: 'GET', url: '/api/repos' })
    assert.equal(res.statusCode, 200)
    assert.equal(res.json<ReposResponse>().source, 'stale')
  })

  it('saves each successful fetch', async () => {
    const cache = memoryCache()
    const { app } = await makeApp({ now: () => 42, reposCache: cache })
    await app.inject({ method: 'GET', url: '/api/repos' })
    await new Promise((r) => setImmediate(r)) // the save isn't awaited by the route
    assert.deepEqual(cache.saved, [{ repos: [sampleRepo], fetchedAt: 42 }])
  })

  it('still works when the store fails to load or save', async () => {
    const { app } = await makeApp({
      reposCache: {
        load: async () => {
          throw new Error('db down')
        },
        save: async () => {
          throw new Error('db down')
        },
      },
    })
    const res = await app.inject({ method: 'GET', url: '/api/repos' })
    assert.equal(res.statusCode, 200)
    assert.equal(res.json<ReposResponse>().source, 'github')
  })
})

describe('POST /api/contact', () => {
  it('stores a valid message and returns 202', async () => {
    const { app, store } = await makeApp()
    const res = await app.inject({ method: 'POST', url: '/api/contact', payload: validMessage })
    assert.equal(res.statusCode, 202)
    assert.deepEqual(res.json(), { ok: true })
    assert.equal(store.messages.length, 1)
    assert.equal(store.messages[0].email, 'ada@example.com')
    assert.match(store.messages[0].id, /^[0-9a-f-]{36}$/)
  })

  it('trims fields before storing', async () => {
    const { app, store } = await makeApp()
    await app.inject({ method: 'POST', url: '/api/contact', payload: { ...validMessage, name: '  Ada  ' } })
    assert.equal(store.messages[0].name, 'Ada')
  })

  it('accepts but drops messages with the honeypot filled', async () => {
    const { app, store } = await makeApp()
    const res = await app.inject({ method: 'POST', url: '/api/contact', payload: { ...validMessage, website: 'http://spam' } })
    assert.equal(res.statusCode, 202)
    assert.equal(store.messages.length, 0)
  })

  for (const [label, payload] of [
    ['an invalid email', { ...validMessage, email: 'not-an-email' }],
    ['a too-short message', { ...validMessage, message: 'hi' }],
    ['a whitespace-only message', { ...validMessage, message: '              ' }],
    ['a missing name', { email: validMessage.email, message: validMessage.message }],
    ['a too-long message', { ...validMessage, message: 'x'.repeat(5001) }],
  ] as const) {
    it(`rejects ${label} with 400 and stores nothing`, async () => {
      const { app, store } = await makeApp()
      const res = await app.inject({ method: 'POST', url: '/api/contact', payload })
      assert.equal(res.statusCode, 400)
      assert.equal(typeof res.json<{ error: string }>().error, 'string')
      assert.equal(store.messages.length, 0)
    })
  }

  it('rate-limits per IP', async () => {
    const { app } = await makeApp({ contactRateLimit: { max: 2, timeWindow: 60_000 } })
    const statuses = []
    for (let i = 0; i < 3; i++) {
      const res = await app.inject({ method: 'POST', url: '/api/contact', payload: validMessage })
      statuses.push(res.statusCode)
    }
    assert.deepEqual(statuses, [202, 202, 429])
  })

  it('rejects oversized bodies', async () => {
    const { app } = await makeApp()
    const res = await app.inject({
      method: 'POST',
      url: '/api/contact',
      payload: { ...validMessage, message: 'x'.repeat(20_000) },
    })
    assert.equal(res.statusCode, 413)
  })
})

describe('errors', () => {
  it('returns JSON 404 for unknown routes', async () => {
    const { app } = await makeApp()
    const res = await app.inject({ method: 'GET', url: '/api/nope' })
    assert.equal(res.statusCode, 404)
    assert.deepEqual(res.json(), { error: 'Not found' })
  })
})
