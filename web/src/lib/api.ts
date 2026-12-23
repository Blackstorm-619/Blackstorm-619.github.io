// The only place components get data from (see decisions/0002 and 0005).
// Phase 1: data is bundled at build time. Phase 3: switch these to fetch('/api/...').

import config from '../../portfolio.config.ts'
import reposJson from '../data/repos.json'
import type { PortfolioConfig, Repo } from '../types.ts'

export async function getRepos(): Promise<Repo[]> {
  return reposJson as Repo[]
}

export function getProfile(): Omit<PortfolioConfig, 'featuredRepos'> {
  const { featuredRepos: _unused, ...profile } = config
  return profile
}
