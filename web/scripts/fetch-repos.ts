// Fetches the featured repos listed in portfolio.config.ts from the GitHub API
// and writes them to src/data/repos.json. Runs before every build (see decisions/0002).
//
// - Uses GITHUB_TOKEN from the environment if set (higher rate limit). Works without it.
// - If any request fails, the existing repos.json is kept and the script exits 0,
//   so a network problem never breaks the build.

import { setDefaultResultOrder } from 'node:dns'
import { readFile, writeFile } from 'node:fs/promises'
import config from '../portfolio.config.ts'
import type { Repo } from '../src/types.ts'

// Some networks (including this dev machine's) time out on IPv6 to api.github.com.
setDefaultResultOrder('ipv4first')

const outFile = new URL('../src/data/repos.json', import.meta.url)

interface GitHubRepo {
  name: string
  description: string | null
  language: string | null
  stargazers_count: number
  topics?: string[]
  homepage: string | null
  html_url: string
  pushed_at: string
}

const headers: Record<string, string> = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'portfolio-build',
}
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`

function safeWebUrl(value: string | null): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}

async function fetchRepo(name: string): Promise<GitHubRepo> {
  const res = await fetch(`https://api.github.com/repos/${config.githubUser}/${name}`, { headers })
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status} ${res.statusText}`)
  return (await res.json()) as GitHubRepo
}

async function main() {
  let repos: Repo[]
  try {
    repos = await Promise.all(
      config.featuredRepos.map(async (featured) => {
        const gh = await fetchRepo(featured.name)
        return {
          name: gh.name,
          description: featured.description ?? gh.description ?? '',
          language: gh.language,
          stars: gh.stargazers_count,
          topics: gh.topics ?? [],
          // Free-text field on GitHub: only keep real web URLs so a `javascript:` value never reaches an href.
          homepage: safeWebUrl(gh.homepage),
          url: gh.html_url,
          updatedAt: gh.pushed_at,
        }
      }),
    )
  } catch (err) {
    const existing = await readFile(outFile, 'utf8').catch(() => null)
    console.warn(`fetch-repos: ${(err as Error).message}`)
    if (existing === null) {
      await writeFile(outFile, '[]\n')
      console.warn('fetch-repos: no snapshot found; wrote an empty list.')
    } else {
      console.warn('fetch-repos: keeping the existing src/data/repos.json.')
    }
    return
  }

  await writeFile(outFile, JSON.stringify(repos, null, 2) + '\n')
  console.log(`fetch-repos: wrote ${repos.length} repos to src/data/repos.json`)
}

await main()
