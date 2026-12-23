// Fetches the featured repos from the GitHub REST API. Used by the build-time snapshot script
// (web/scripts/fetch-repos.ts) and by the API's /api/repos route (api/src/routes/repos.ts).
//
// Callers on networks with broken IPv6 should call dns.setDefaultResultOrder('ipv4first') first.

import type { PortfolioConfig, Repo } from './types.ts'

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

export interface FetchReposOptions {
  /** GitHub token for a higher rate limit. Optional. */
  token?: string
  /** Per-request timeout. Default 10 s. */
  timeoutMs?: number
  userAgent?: string
}

/** Only http(s) URLs survive, so a `javascript:` homepage from GitHub never reaches an href. */
export function safeWebUrl(value: string | null | undefined): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}

/**
 * Fetches every featured repo, in config order. Rejects if any request fails, so callers can
 * fall back to their last good copy instead of showing a partial list.
 */
export async function fetchFeaturedRepos(
  config: Pick<PortfolioConfig, 'githubUser' | 'featuredRepos'>,
  options: FetchReposOptions = {},
): Promise<Repo[]> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': options.userAgent ?? 'portfolio',
  }
  if (options.token) headers.Authorization = `Bearer ${options.token}`

  return Promise.all(
    config.featuredRepos.map(async (featured) => {
      const url = `https://api.github.com/repos/${encodeURIComponent(config.githubUser)}/${encodeURIComponent(featured.name)}`
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(options.timeoutMs ?? 10_000) })
      if (!res.ok) throw new Error(`${featured.name}: HTTP ${res.status} ${res.statusText}`)
      const gh = (await res.json()) as GitHubRepo
      return {
        name: gh.name,
        description: featured.description ?? gh.description ?? '',
        language: gh.language,
        stars: gh.stargazers_count,
        topics: gh.topics ?? [],
        homepage: safeWebUrl(gh.homepage),
        url: gh.html_url,
        updatedAt: gh.pushed_at,
      }
    }),
  )
}
