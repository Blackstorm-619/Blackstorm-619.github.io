// Entry point: wires real dependencies into the app and starts listening.
// Run with `node src/server.ts` (Node's built-in type stripping; decisions/0007, 0010).

import { setDefaultResultOrder } from 'node:dns'
import { fetchFeaturedRepos } from '../../shared/github.ts'
import portfolio from '../../shared/portfolio.config.ts'
import { buildApp } from './app.ts'
import { env } from './config.ts'
import { createSql } from './db/client.ts'
import { migrate } from './db/migrate.ts'
import { createPgMessageStore, createPgReposCache } from './db/stores.ts'
import { createFileStore } from './store.ts'

// Some networks time out on IPv6 to api.github.com.
setDefaultResultOrder('ipv4first')

// With a database, the schema is brought up to date before any request is served (decisions/0014).
// If that fails, the process exits and Docker restarts it.
const sql = env.database ? createSql(env.database) : null
const appliedMigrations = sql ? await migrate(sql) : []

// The saved repos cache is only reused for the same featured-repo list.
const reposConfigKey = JSON.stringify([portfolio.githubUser, portfolio.featuredRepos])

const app = await buildApp({
  logger: { level: env.logLevel },
  trustProxy: env.trustProxyHops > 0 ? env.trustProxyHops : false,
  reposTtlMs: env.reposTtlMs,
  fetchRepos: () => fetchFeaturedRepos(portfolio, { token: env.githubToken, userAgent: 'portfolio-api' }),
  reposCache: sql ? createPgReposCache(sql, reposConfigKey) : undefined,
  store: sql ? createPgMessageStore(sql) : createFileStore(env.contactStorePath),
})

if (sql) {
  app.log.info({ appliedMigrations }, 'database ready')
  // Runs after the server stops taking requests, so in-flight queries can finish.
  app.addHook('onClose', async () => {
    await sql.end({ timeout: 5 })
  })
} else {
  app.log.info({ path: env.contactStorePath }, 'no database configured: contact messages go to a file')
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    app.log.info({ signal }, 'shutting down')
    app.close().then(
      () => process.exit(0),
      (err: unknown) => {
        app.log.error({ err }, 'error during shutdown')
        process.exit(1)
      },
    )
  })
}

await app.listen({ host: env.host, port: env.port })
