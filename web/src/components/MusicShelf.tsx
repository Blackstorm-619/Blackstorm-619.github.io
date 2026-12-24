import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { MusicItem } from '../../../shared/types.ts'
import styles from './MusicShelf.module.css'

// --- Spotify iFrame API (decisions/0022) ------------------------------------------------------
// Spotify's official embed API: no key, no backend. The script is loaded once, only when the
// player comes near the viewport and at least one track has a link.

interface PlaybackEvent {
  data?: { isPaused?: boolean }
}

interface EmbedController {
  loadEntity(uri: string): void
  /** Older loader; the only documented place for theme: 'dark'. */
  loadUri(uri: string, preferVideo?: boolean, startAt?: number, theme?: 'dark'): void
  pause(): void
  destroy(): void
  addListener(event: 'ready' | 'playback_started' | 'playback_update', callback: (event: PlaybackEvent) => void): void
}

interface SpotifyIFrameApi {
  createController(
    element: HTMLElement,
    options: { uri: string; width?: string | number; height?: string | number; theme?: 'dark' },
    callback: (controller: EmbedController) => void,
  ): void
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyIFrameApi) => void
  }
}

const SPOTIFY_API_SRC = 'https://open.spotify.com/embed/iframe-api/v1'
const PLAYER_HEIGHT = 80 // Spotify's slim embed: one short bar (its other layout is 152px tall)
const LOAD_TIMEOUT_MS = 10_000

let apiPromise: Promise<SpotifyIFrameApi> | null = null

function loadSpotifyApi(): Promise<SpotifyIFrameApi> {
  apiPromise ??= new Promise<SpotifyIFrameApi>((resolve, reject) => {
    const script = document.createElement('script')
    const fail = () => {
      window.clearTimeout(timeout)
      window.onSpotifyIframeApiReady = undefined // a late callback from this attempt must not resolve a retry
      apiPromise = null // allow a retry on the next mount
      script.remove()
      reject(new Error('Spotify player failed to load'))
    }
    // A blocker can let the script load yet stop it from calling back: give up after 10 s.
    const timeout = window.setTimeout(fail, LOAD_TIMEOUT_MS)
    window.onSpotifyIframeApiReady = (api) => {
      window.clearTimeout(timeout)
      resolve(api)
    }
    script.src = SPOTIFY_API_SRC
    script.async = true
    script.onerror = fail
    document.head.append(script)
  })
  return apiPromise
}

/** Loads a track with Spotify's dark theme (loadUri), falling back to loadEntity. */
function loadDark(controller: EmbedController, uri: string) {
  if (typeof controller.loadUri === 'function') controller.loadUri(uri, false, 0, 'dark')
  else controller.loadEntity(uri)
}

/** "https://open.spotify.com/track/<id>?si=..." (or a spotify: URI) -> "spotify:track:<id>". */
function toSpotifyUri(url?: string): string | undefined {
  if (!url) return undefined
  if (url.startsWith('spotify:')) return url
  const match = /open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/([A-Za-z0-9]+)/.exec(url)
  return match ? `spotify:${match[1]}:${match[2]}` : undefined
}

interface Props {
  items: MusicItem[]
}

/**
 * Music (milestone 8, decisions/0022): one compact centred column (420px at most): the dark
 * Spotify player, the selected song's cover with a glossy record half out to its right and a
 * a tray of thumbnails between two rails (as wide as the player) that the cover sits on, and a
 * title + status label. Picking a thumbnail swaps the featured cover (the record slides back in and
 * out again) and loads the track. The record spins only while Spotify reports playback (never
 * with reduced motion: CSS). Tracks without a link show a message in the player slot; songs
 * without a cover get a typographic sleeve.
 */
export function MusicShelf({ items }: Props) {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
  // Playback has started on the selected song at least once ("Paused" rather than "Selected").
  const [started, setStarted] = useState(false)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0) // bumped by Retry: runs the player effect again
  const hostRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<EmbedController | null>(null)
  // The track picked before the player finished loading, to load once it's ready.
  const wantedUriRef = useRef<string | undefined>(undefined)

  const uris = items.map((item) => toSpotifyUri(item.spotifyUrl))
  const activeUri = uris[active]
  // The player starts on the first track with a link.
  const startUri = uris.find(Boolean)

  // Create the player once, when it nears the viewport. Destroyed on unmount.
  useEffect(() => {
    const host = hostRef.current
    const firstUri = startUri
    if (!host || !firstUri) return
    let cancelled = false
    let controller: EmbedController | null = null

    const create = () => {
      loadSpotifyApi()
        .then((api) => {
          if (cancelled) return
          // Spotify replaces the element it is given with its iframe, so give it one React doesn't own.
          const target = document.createElement('div')
          host.replaceChildren(target)
          // theme: 'dark' isn't documented for createController (Spotify documents it only on
          // loadUri), so it's passed here and every track is (re)loaded through loadUri(..., 'dark').
          const options = { uri: firstUri, width: '100%', height: PLAYER_HEIGHT, theme: 'dark' as const }
          api.createController(target, options, (created) => {
            if (cancelled) return created.destroy()
            controller = created
            controllerRef.current = created
            loadDark(created, wantedUriRef.current ?? firstUri)
            created.addListener('playback_started', () => {
              setPlaying(true)
              setStarted(true)
            })
            created.addListener('playback_update', (event) => {
              if (typeof event.data?.isPaused !== 'boolean') return
              setPlaying(!event.data.isPaused)
              if (!event.data.isPaused) setStarted(true)
            })
          })
        })
        .catch(() => {
          if (!cancelled) setFailed(true)
        })
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          create()
        }
      },
      { rootMargin: '300px 0px' },
    )
    observer.observe(host)

    return () => {
      cancelled = true
      observer.disconnect()
      controller?.destroy() // removes the iframe and its listeners
      controllerRef.current = null
      setPlaying(false) // the next player starts stopped
      host.replaceChildren()
    }
  }, [startUri, attempt])

  const select = (index: number) => {
    if (index === active) return
    setActive(index)
    setPlaying(false)
    setStarted(false)
    const uri = uris[index]
    wantedUriRef.current = uri
    if (uri && controllerRef.current) loadDark(controllerRef.current, uri)
    // No link: the player is hidden, so stop whatever it was playing.
    else controllerRef.current?.pause()
  }

  if (items.length === 0) return null
  const activeItem = items[active]
  const showPlayer = Boolean(activeUri) && !failed
  const isPlaying = playing && showPlayer
  const hint = failed && activeUri ? "Couldn't load the Spotify player." : 'Spotify link coming soon.'

  return (
    <div className={styles.music} style={{ '--count': items.length } as CSSProperties}>
      <div className={styles.player}>
        {/* Always mounted, so screen readers announce changes (a failed load, a track without a link). */}
        <span className="sr-only" role="status">
          {showPlayer ? '' : `${activeItem.title}: ${hint}`}
        </span>
        {/* Spotify's iframe goes in here (kept mounted so switching tracks reuses it). */}
        <div ref={hostRef} className={styles.embed} hidden={!showPlayer} />
        {!showPlayer && (
          <div className={styles.placeholder}>
            <span className={styles.placeholderDisc} aria-hidden="true" />
            <span className={styles.placeholderText}>
              <span className={styles.placeholderTitle}>{activeItem.title}</span>
              <span className={styles.placeholderHint} aria-hidden="true">
                {hint}
              </span>
              {failed && activeUri && (
                <button
                  type="button"
                  className={styles.retry}
                  onClick={() => {
                    setFailed(false)
                    setAttempt((n) => n + 1)
                  }}
                >
                  Retry
                </button>
              )}
            </span>
          </div>
        )}
      </div>

      {/* Featured: keyed by song, so the entrance (cover fades in, record slides out) replays on every switch. */}
      <div key={`${activeItem.title}-${active}`} className={styles.featured} data-playing={isPlaying ? '' : undefined}>
        <span className={styles.disc} aria-hidden="true">
          <span className={styles.vinyl} />
        </span>
        <div className={styles.featuredCover}>
          <Sleeve item={activeItem} />
        </div>
      </div>

      {/* The crate: two slim rails with the thumbnails packed between them. */}
      <div className={styles.crate}>
        <ul className={styles.thumbs} aria-label="Songs">
          {items.map((item, index) => {
            const selected = index === active
            return (
              <li key={`${item.title}-${index}`} className={styles.thumbSlot} data-active={selected ? '' : undefined}>
                <button
                  type="button"
                  className={styles.thumb}
                  aria-pressed={selected}
                  aria-label={item.title}
                  onClick={() => select(index)}
                >
                  <Sleeve item={item} small />
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      {/* Which song is selected, and what the player is doing with it. */}
      <p className={styles.nowLabel}>
        <span className={styles.nowTitle}>{activeItem.title}</span>
        <span className={styles.nowStatus} data-playing={isPlaying ? '' : undefined}>
          {isPlaying ? 'Now playing' : started && showPlayer ? 'Paused' : 'Selected'}
        </span>
        {activeItem.note && <span className={styles.note}>{activeItem.note}</span>}
      </p>
    </div>
  )
}

/** Album art (uncropped), or a typographic sleeve until a cover is added. Decorative: the title is in text nearby. */
function Sleeve({ item, small = false }: { item: MusicItem; small?: boolean }) {
  if (item.cover) {
    return <img className={styles.cover} src={item.cover} alt="" loading="lazy" decoding="async" />
  }
  return (
    <span className={styles.sleeveArt} data-small={small ? '' : undefined} aria-hidden="true">
      <span className={styles.sleeveTitle}>{item.title}</span>
    </span>
  )
}
