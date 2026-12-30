import { useState } from 'react'
import type { CaseStudy } from '../../../shared/types.ts'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.ts'
import styles from './MediaGallery.module.css'

interface Item {
  src: string
  alt: string
  video: boolean
  /** Still frame for a video (its poster and thumbnail): the case study's `preview`. */
  poster?: string
}

const isVideo = (src: string) => /\.(mp4|webm)$/i.test(src)

/** Demo first, then the preview screenshot, then the gallery (decisions/0025). Paths already have the base path. */
function galleryItems(caseStudy: CaseStudy | undefined): Item[] {
  if (!caseStudy) return []
  const { demo, preview, gallery = [] } = caseStudy
  const items: Item[] = []
  if (demo) items.push({ ...demo, video: isVideo(demo.src), poster: preview?.src })
  if (preview) items.push({ ...preview, video: false })
  for (const shot of gallery) items.push({ ...shot, video: isVideo(shot.src) })
  return items
}

/**
 * The drawer's media slot (renders nothing without media): one large item, plus a thumbnail strip when there's more than one.
 * Videos are muted and loop with controls; they autoplay unless the visitor prefers reduced motion.
 */
export function MediaGallery({ caseStudy }: { caseStudy: CaseStudy | undefined }) {
  const items = galleryItems(caseStudy)
  const [selected, setSelected] = useState(0)
  const reduced = usePrefersReducedMotion()
  const current = items[selected] ?? items[0]
  if (!current) return null

  return (
    <div className={styles.gallery}>
      <figure className={styles.stage}>
        {current.video ? (
          <video
            // A new element per video, so switching restarts cleanly.
            key={current.src}
            src={current.src}
            poster={current.poster}
            aria-label={current.alt}
            muted
            loop
            playsInline
            controls
            autoPlay={!reduced}
            preload={reduced ? 'none' : 'metadata'}
          />
        ) : (
          <img key={current.src} src={current.src} alt={current.alt} loading="lazy" decoding="async" />
        )}
      </figure>

      {items.length > 1 && (
        <ul className={styles.thumbs} aria-label="Screenshots and demo">
          {items.map((item, index) => (
            <li key={item.src}>
              <button
                type="button"
                className={styles.thumb}
                aria-pressed={index === selected}
                aria-label={`${item.video ? 'Play demo video' : 'Show screenshot'}: ${item.alt}`}
                onClick={() => setSelected(index)}
              >
                {item.video && !item.poster ? (
                  <span className={styles.thumbText}>Demo</span>
                ) : (
                  <img src={item.video ? item.poster : item.src} alt="" loading="lazy" decoding="async" />
                )}
                {item.video && (
                  <span className={styles.play} aria-hidden="true">
                    ▶
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
