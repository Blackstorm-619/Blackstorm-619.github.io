import type { MediaRef } from '../../../shared/types.ts'
import styles from './FigurePlate.module.css'

interface Props {
  media: MediaRef
  /** Decorative copy (the floating hover plate): hidden from screen readers. */
  decorative?: boolean
  /** The plate may scroll sideways (the drawer's diagram): keyboard users can focus it and scroll with the arrows. */
  scrollable?: boolean
  /** Id of the heading that names the scrollable group (the image's own alt is then not repeated). */
  labelledBy?: string
}

/** A picture on a drafting plate: thin rule border, small radius, caption only when one was approved. */
export function FigurePlate({ media, decorative = false, scrollable = false, labelledBy }: Props) {
  return (
    <figure
      className={styles.plate}
      {...(scrollable && {
        tabIndex: 0,
        role: 'group',
        ...(labelledBy ? { 'aria-labelledby': labelledBy } : { 'aria-label': media.alt }),
      })}
    >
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
