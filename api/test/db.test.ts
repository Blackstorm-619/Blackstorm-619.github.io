// PostgreSQL integration tests (decisions/0014). Skipped unless TEST_DATABASE_URL is set.
// They drop and recreate the public schema, so the database name must end in "_test".
//
//   docker run --rm -d --name portfolio-pg-test -p 127.0.0.1:55432:5432 \
//     -e POSTGRES_PASSWORD=test -e POSTGRES_DB=portfolio_test postgres:18-alpine
//   TEST_DATABASE_URL=postgres://postgres:test@127.0.0.1:55432/portfolio_test npm test
//   docker rm -f portfolio-pg-test

import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, it } from 'node:test'
import type { Sql } from 'postgres'
import type { Repo } from '../../shared/types.ts'
import { buildApp } from '../src/app.ts'
import { createSql } from '../src/db/client.ts'
import { migrate } from '../src/db/migrate.ts'
import { createPgMessageStore, createPgReposCache } from '../src/db/stores.ts'

const url = process.env.TEST_DATABASE_URL
if (url && !new URL(url).pathname.endsWith('_test')) {
  throw new Error('TEST_DATABASE_URL must name a database ending in "_test": these tests reset its schema')
}

const repo: Repo = {
  name: 'feedrank',
  description: 'Feed ranking',
  language: 'C++',
  stars: 3,
  topics: ['ranking'],
  homepage: null,
  url: 'https://github.com/Blackstorm-619/feedrank',
  updatedAt: '2026-07-15T00:00:00Z',
}

describe('PostgreSQL', { skip: url ? false : 'TEST_DATABASE_URL not set' }, () => {
  let sql: Sql

  before(async () => {
    sql = createSql({ url })
    await sql.unsafe('drop schema public cascade; create schema public')
  })
  after(async () => {
    await sql?.end({ timeout: 5 })
  })

  describe('migrate', () => {
    it('applies every migration once, then nothing', async () => {
      const first = await migrate(sql)
      assert.ok(first.includes('0001_init.sql'))
      assert.deepEqual(await migrate(sql), [])
    })

    it('applies a new file and rolls back all of a run when one file fails', async () => {
      const dir = await mkdtemp(join(tmpdir(), 'migrations-'))
      try {
        await writeFile(join(dir, '9001_good.sql'), 'create table test_good (id int);')
        await writeFile(join(dir, '9002_bad.sql'), 'this is not sql;')
        await assert.rejects(migrate(sql, dir))
        const [table] = await sql`select to_regclass('test_good') as name`
        assert.equal(table?.name, null, '9001 was rolled back with 9002')

        await rm(join(dir, '9002_bad.sql'))
        assert.deepEqual(await migrate(sql, dir), ['9001_good.sql'])
      } finally {
        await rm(dir, { recursive: true, force: true })
        await sql`drop table if exists test_good`
        await sql`delete from schema_migrations where name like '9%'`
      }
    })
  })

  describe('message store', () => {
    it('saves a message and refuses a duplicate id', async () => {
      const store = createPgMessageStore(sql)
      const message = {
        id: '6f1c1c9e-2f0a-4c84-9d1e-1b1b4c1f0a01',
        receivedAt: '2026-12-23T10:00:00.000Z',
        name: 'Ada',
        email: 'ada@example.com',
        message: 'Hello from the db test',
      }
      await store.save(message)
      const [row] = await sql`select name, email, message, received_at from contact_messages where id = ${message.id}`
      assert.equal(row?.name, 'Ada')
      assert.equal((row?.received_at as Date).toISOString(), message.receivedAt)
      await assert.rejects(store.save(message), /duplicate key/)
    })
  })

  describe('repos cache', () => {
    it('round-trips the saved entry, and ignores one saved for another repo list', async () => {
      const cache = createPgReposCache(sql, 'list-a')
      assert.equal(await cache.load(), null)
      await cache.save({ repos: [repo], fetchedAt: Date.parse('2026-12-23T10:00:00Z') })
      assert.deepEqual(await cache.load(), { repos: [repo], fetchedAt: Date.parse('2026-12-23T10:00:00Z') })

      await cache.save({ repos: [], fetchedAt: Date.parse('2026-12-23T11:00:00Z') })
      assert.deepEqual((await cache.load())?.repos, [], 'the single row is overwritten')

      assert.equal(await createPgReposCache(sql, 'list-b').load(), null)
    })
  })

  describe('app with PostgreSQL', () => {
    it('stores a POSTed contact message in the table', async () => {
      const app = await buildApp({
        fetchRepos: async () => [repo],
        reposTtlMs: 60_000,
        store: createPgMessageStore(sql),
      })
      try {
        const res = await app.inject({
          method: 'POST',
          url: '/api/contact',
          payload: { name: 'Grace', email: 'grace@example.com', message: 'Stored through the api' },
        })
        assert.equal(res.statusCode, 202)
        const [row] = await sql`select count(*)::int as n from contact_messages where name = 'Grace'`
        assert.equal(row?.n, 1)
      } finally {
        await app.close()
      }
    })
  })
})
