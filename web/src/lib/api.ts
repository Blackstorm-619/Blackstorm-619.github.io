// The only place components get data from (decisions/0002, 0012).

import type {
  ApiError,
  CaseStudy,
  ContactRequest,
  ExperienceEntry,
  Highlight,
  InterestGroup,
  MediaRef,
  PortfolioConfig,
  Repo,
  ReposResponse,
} from '../../../shared/types.ts'
import config from '../../../shared/portfolio.config.ts'
import snapshot from '../data/repos.json'

/**
 * False in the static build for GitHub Pages (`npm run build:pages`, Vite mode "pages",
 * decisions/0015): there is no server, so nothing calls /api and the contact form is hidden.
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
 * Site profile. Synchronous on purpose: it's static content from shared/portfolio.config.ts,
 * bundled into the page, and isn't served by the API (decisions/0012).
 */
export function getProfile(): Omit<PortfolioConfig, 'featuredRepos' | 'experience' | 'highlights' | 'interests'> {
  const { featuredRepos: _repos, experience: _experience, highlights: _highlights, interests: _interests, ...profile } =
    config
  return { ...profile, resumeUrl: profile.resumeUrl && sitePath(profile.resumeUrl) }
}

// The getters below are synchronous for the same reason as getProfile(): bundled config (decisions/0020).

export function getExperience(): ExperienceEntry[] {
  return config.experience ?? []
}

export function getHighlights(): Highlight[] {
  return config.highlights ?? []
}

export function getInterests(): InterestGroup[] {
  return config.interests ?? []
}

/** What the config adds to a GitHub repo: display title and case study. */
export interface ProjectInfo {
  title: string
  caseStudy?: CaseStudy
}

/** "LLM_from_scratch_solo" -> "LLM from scratch solo", "Chatbots-" -> "Chatbots" */
function repoDisplayName(name: string) {
  return name.replace(/[_-]+/g, ' ').trim()
}

const withSitePath = (media?: MediaRef): MediaRef | undefined => media && { ...media, src: sitePath(media.src) }

/**
 * Title and case study for a repo from getRepos(), matched by name (case-insensitively, as GitHub
 * does). Preview and diagram paths get the deploy's base path, like resumeUrl.
 */
export function getProjectInfo(repoName: string): ProjectInfo {
  const entry = config.featuredRepos.find((r) => r.name.toLowerCase() === repoName.toLowerCase())
  const caseStudy = entry?.caseStudy && {
    ...entry.caseStudy,
    preview: withSitePath(entry.caseStudy.preview),
    diagram: withSitePath(entry.caseStudy.diagram),
  }
  return { title: entry?.title ?? repoDisplayName(repoName), caseStudy }
}

/**
 * Turns a site-root path from the config ("/resume.pdf") into one that works under the deploy's
 * base path: GitHub Pages serves a project repo at /<repo>/. Full URLs are returned unchanged.
 */
function sitePath(url: string): string {
  if (!url.startsWith('/') || url.startsWith('//')) return url
  return import.meta.env.BASE_URL.replace(/\/$/, '') + url
}

/** Sends the contact form. Throws an Error with a message that can be shown to the user. */
export async function sendContact(request: ContactRequest): Promise<void> {
  let res: Response
  try {
    res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(request),
    })
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and try again.")
  }
  if (res.ok) return
  if (res.status === 429) throw new Error("You've sent several messages already. Please try again later.")
  const body = (await res.json().catch(() => null)) as ApiError | null
  throw new Error(res.status < 500 && body?.error ? body.error : 'Something went wrong. Please try again later.')
}
