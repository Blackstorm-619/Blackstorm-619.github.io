import type { MediaRef } from '../../../shared/types.ts'
import styles from './FigurePlate.module.css'

interface Props {
  media: MediaRef
  /** Decorative copy (the floating hover plate): hidden from screen readers. */
  decorative?: boolean
}

/** A picture on a drafting plate: thin rule border, small radius, caption only when one was approved. */
export function FigurePlate({ media, decorative = false }: Props) {
  return (
    <figure className={styles.plate}>
      <img
        className={styles.image}
        src={media.src}
        alt={decorative ? '' : media.alt}
        loading="lazy"
        decoding="async"
      />
      {media.caption && <figcaption className={styles.caption}>{media.caption}</figcaption>}
    </figure>
  )
}
