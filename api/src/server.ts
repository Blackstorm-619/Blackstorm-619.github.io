// Entry point: wires real dependencies into the app and starts listening.
// Run with `node src/server.ts` (Node's built-in type stripping; decisions/0007, 0010).

import { setDefaultResultOrder } from 'node:dns'
import { fetchFeaturedRepos } from '../../shared/github.ts'
import portfolio from '../../shared/portfolio.config.ts'
import { buildApp } from './app.ts'
import { env } from './config.ts'
import { createFileStore } from './store.ts'

// Some networks time out on IPv6 to api.github.com.
setDefaultResultOrder('ipv4first')

const app = await buildApp({
  logger: { level: env.logLevel },
  trustProxy: env.trustProxyHops > 0 ? env.trustProxyHops : false,
  reposTtlMs: env.reposTtlMs,
  fetchRepos: () => fetchFeaturedRepos(portfolio, { token: env.githubToken, userAgent: 'portfolio-api' }),
  store: createFileStore(env.contactStorePath),
})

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
