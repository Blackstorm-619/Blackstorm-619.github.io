// The only place components get data from (decisions/0002, 0012).

import type {
  CaseStudy,
  ExperienceEntry,
  InterestGroup,
  MediaRef,
  PortfolioConfig,
  Repo,
  ReposResponse,
} from '../../../shared/types.ts'
import config from '../../../shared/portfolio.config.ts'
import snapshot from '../data/repos.json'
import firstMazes from '../../public/wasm/first-maze.json'
import type { Orientation } from './mazeSizes.ts'
import type { Maze } from './pathcore.ts'

/**
 * False in the static build for GitHub Pages (`npm run build:pages`, Vite mode "pages",
 * decisions/0015): there is no server, so nothing calls /api. (The contact form was removed from
 * the frontend altogether: decisions/0021.)
 */
export const apiEnabled = import.meta.env.MODE !== 'pages'

/**
 * Featured repos from the API (cached GitHub data). In the static build, or if the API can't be
 * reached (for example `npm run dev` with no API running), the build-time snapshot is used
 * instead, so the projects section never ends up empty.
 */
export async function getRepos(signal?: AbortSignal): Promise<Repo[]> {
  if (!apiEnabled) return snapshot as Repo[]
  try {
    const res = await fetch('/api/repos', { signal, headers: { Accept: 'application/json' } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const body = (await res.json()) as ReposResponse
    return body.repos
  } catch (err) {
    if (signal?.aborted) throw err
    console.warn('Using the bundled project list:', (err as Error).message)
    return snapshot as Repo[]
  }
}

/**
 * The repo list for the first render when it is already bundled (the static build has no API), so the
 * projects section doesn't start empty and push the page down when it fills in. Null when the API is used.
 */
export function getInitialRepos(): Repo[] | null {
  return apiEnabled ? null : (snapshot as Repo[])
}

/**
 * Site profile. Synchronous on purpose: it's static content from shared/portfolio.config.ts,
 * bundled into the page, and isn't served by the API (decisions/0012).
 */
export function getProfile(): Omit<PortfolioConfig, 'featuredRepos' | 'experience' | 'interests'> {
  const { featuredRepos: _repos, experience: _experience, interests: _interests, ...profile } = config
  return { ...profile, resumeUrl: profile.resumeUrl && sitePath(profile.resumeUrl) }
}

// The getters below are synchronous for the same reason as getProfile(): bundled config (decisions/0020).

export function getExperience(): ExperienceEntry[] {
  return config.experience ?? []
}

/** Interest groups, with image paths given the deploy's base path (like resumeUrl). */
export function getInterests(): InterestGroup[] {
  const path = (src?: string) => src && sitePath(src)
  return (config.interests ?? []).map((group): InterestGroup => {
    switch (group.layout) {
      case 'music':
        return { ...group, items: group.items.map((item) => ({ ...item, cover: path(item.cover) })) }
      case 'posters':
        return { ...group, items: group.items.map((item) => ({ ...item, poster: path(item.poster) })) }
      case 'figurines':
        return { ...group, items: group.items.map((item) => ({ ...item, avatar: path(item.avatar) })) }
    }
  })
}

/** Slugs of the featured projects, for #slug links. */
export function getProjectSlugs(): string[] {
  return config.featuredRepos.map((r) => r.slug)
}

/**
 * The live demo's pre-rendered first frame (public/wasm/first-maze.json, made by
 * scripts/make-first-maze.ts), bundled so it draws before the WebAssembly module loads.
 */
export function getFirstMaze(orientation: Orientation): Maze & { seed: number } {
  const frame = firstMazes[orientation]
  return { ...frame, walls: Uint8Array.from(frame.walls) }
}

/** What the config adds to a GitHub repo: display title and case study. */
export interface ProjectInfo {
  slug: string
  title: string
  result?: string
  caseStudy?: CaseStudy
}

/** "LLM_from_scratch_solo" -> "LLM from scratch solo", "flask-ecommerce-app" -> "flask ecommerce app" */
function repoDisplayName(name: string) {
  return name.replace(/[_-]+/g, ' ').trim()
}

const withSitePath = (media?: MediaRef): MediaRef | undefined => media && { ...media, src: sitePath(media.src) }

/**
 * Title and case study for a repo from getRepos(), matched by name (case-insensitively, as GitHub
 * does). Preview, demo and diagram paths get the deploy's base path, like resumeUrl.
 */
export function getProjectInfo(repoName: string): ProjectInfo {
  const entry = config.featuredRepos.find((r) => r.name.toLowerCase() === repoName.toLowerCase())
  const caseStudy = entry?.caseStudy && {
    ...entry.caseStudy,
    preview: withSitePath(entry.caseStudy.preview),
    demo: withSitePath(entry.caseStudy.demo),
    gallery: entry.caseStudy.gallery?.map((shot) => ({ ...shot, src: sitePath(shot.src) })),
    diagram: withSitePath(entry.caseStudy.diagram),
  }
  return {
    slug: entry?.slug ?? repoName.toLowerCase(),
    title: entry?.title ?? repoDisplayName(repoName),
    result: entry?.result,
    caseStudy,
  }
}

/**
 * Turns a site-root path from the config ("/resume.pdf") into one that works under the deploy's
 * base path: GitHub Pages serves a project repo at /<repo>/. Full URLs are returned unchanged.
 */
export function sitePath(url: string): string {
  if (!url.startsWith('/') || url.startsWith('//')) return url
  return import.meta.env.BASE_URL.replace(/\/$/, '') + url
}
