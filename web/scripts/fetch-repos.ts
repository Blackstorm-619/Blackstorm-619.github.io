// Writes the featured repos to src/data/repos.json. Runs before every build (decisions/0002, 0012).
// The snapshot is what the site shows if /api/repos can't be reached.
//
// - Uses GITHUB_TOKEN from the environment if set (higher rate limit). Works without it.
// - If any request fails, the existing repos.json is kept and the script exits 0,
//   so a network problem never breaks the build.

import { setDefaultResultOrder } from 'node:dns'
import { readFile, writeFile } from 'node:fs/promises'
import { fetchFeaturedRepos } from '../../shared/github.ts'
import config from '../../shared/portfolio.config.ts'

// Some networks (including this dev machine's) time out on IPv6 to api.github.com.
setDefaultResultOrder('ipv4first')

const outFile = new URL('../src/data/repos.json', import.meta.url)

try {
  const repos = await fetchFeaturedRepos(config, { token: process.env.GITHUB_TOKEN, userAgent: 'portfolio-build' })
  await writeFile(outFile, JSON.stringify(repos, null, 2) + '\n')
  console.log(`fetch-repos: wrote ${repos.length} repos to src/data/repos.json`)
} catch (err) {
  console.warn(`fetch-repos: ${(err as Error).message}`)
  const existing = await readFile(outFile, 'utf8').catch(() => null)
  if (existing === null) {
    await writeFile(outFile, '[]\n')
    console.warn('fetch-repos: no snapshot found; wrote an empty list.')
  } else {
    console.warn('fetch-repos: keeping the existing src/data/repos.json.')
  }
}
