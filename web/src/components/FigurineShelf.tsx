import { useId, type CSSProperties } from 'react'
import type { FigurineItem } from '../../../shared/types.ts'
import styles from './FigurineShelf.module.css'

/**
 * Sports personalities (milestone 8): a collector's shelf of figurines on glowing pedestals.
 * Hover or keyboard focus lifts a figurine with a little bobble (transform only; none with
 * reduced motion) and highlights its nickname. Until `avatar` is set, a stylised jersey with the
 * player's number stands in (no drawn faces).
 */
export function FigurineShelf({ items }: { items: FigurineItem[] }) {
  const baseId = useId() // names each focusable figure explicitly (aria-labelledby)
  return (
    <ul className={styles.shelf}>
      {items.map((item, index) => (
        <li key={`${item.title}-${index}`} className={styles.slot}>
          {/* Focusable so the keyboard gets the same lift and highlight as hover. */}
          <figure className={styles.figure} tabIndex={0} aria-labelledby={`${baseId}-${index}`}>
            <div className={styles.stage}>
              <div className={styles.lift}>
                <div className={styles.bob}>
                  {item.avatar ? (
                    <img
                      className={styles.avatar}
                      src={item.avatar}
                      alt=""
                      /* named by the figcaption */ loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <Standee item={item} />
                  )}
                </div>
              </div>
              <span className={styles.pedestal} aria-hidden="true" />
            </div>
            <figcaption className={styles.caption}>
              <span id={`${baseId}-${index}`} className={styles.name}>
                {item.title}
              </span>
              {(item.nickname || item.number) && (
                <span className={styles.nickname}>
                  {item.nickname}
                  {item.nickname && item.number && ' · '}
                  {item.number && `#${item.number}`}
                </span>
              )}
              {item.note && <span className={styles.note}>{item.note}</span>}
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  )
}

// Jersey outlines (viewBox 0 0 120 140).
const TEE_BODY = (neck: string) =>
  `M34 8 L50 3 ${neck} L86 8 L114 34 L98 52 L90 45 L90 136 Q60 140 30 136 L30 45 L22 52 L6 34 Z`
const NECKS = { crew: 'Q60 13 70 3', v: 'L60 17 L70 3' } as const
const RAGLAN = ['M34 8 L50 3 L53 7 L30 45 L22 52 L6 34 Z', 'M86 8 L70 3 L67 7 L90 45 L98 52 L114 34 Z']
const CUFFS = 'M6 34 L22 52 M114 34 L98 52'
const TANK_BODY = 'M40 4 Q60 32 80 4 L92 6 Q88 40 102 54 L102 136 Q60 140 18 136 L18 54 Q32 40 28 6 Z'
const TANK_TRIM = 'M40 4 Q60 32 80 4 M28 6 Q32 40 18 54 M92 6 Q88 40 102 54'
const TANK_STRIPES = 'M22 62 L22 133 M98 62 L98 133'

/**
 * Placeholder: a stylised jersey on a stand, coloured from the config's `jersey` kit (cut and
 * colours only, no logos) with the number. Decorative.
 */
function Standee({ item }: { item: FigurineItem }) {
  const fillId = useId() // one gradient per standee: ids must be unique in the page
  const kit = item.jersey
  const tank = kit?.cut === 'tank'
  const neck = kit?.collar === 'v' ? NECKS.v : NECKS.crew
  // Kit colours reach the SVG and the number as custom properties (styles in the CSS module).
  const colours = {
    '--kit-body': kit?.body,
    '--kit-shoulders': kit?.shoulders,
    '--kit-trim': kit?.trim,
    '--kit-number': kit?.number,
    '--kit-outline': kit?.numberOutline,
  } as CSSProperties
  return (
    <div
      className={styles.standee}
      style={colours}
      data-outline={kit?.numberOutline ? '' : undefined}
      aria-hidden="true"
    >
      <svg className={styles.jersey} viewBox="0 0 120 140" focusable="false">
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className={styles.kitTop} />
            <stop offset="1" className={styles.kitBottom} />
          </linearGradient>
        </defs>
        <path
          d={tank ? TANK_BODY : TEE_BODY(neck)}
          fill={`url(#${fillId})`}
          className={styles.jerseyOutline}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {!tank && kit?.shoulders && RAGLAN.map((d) => <path key={d} d={d} className={styles.kitShoulders} />)}
        {tank ? (
          <>
            <path d={TANK_STRIPES} className={styles.kitTrim} fill="none" strokeWidth="3" strokeLinecap="round" />
            <path d={TANK_TRIM} className={styles.kitTrim} fill="none" strokeWidth="4.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d={CUFFS} className={styles.kitTrim} fill="none" strokeWidth="4" strokeLinecap="round" />
            <path d={`M50 3 ${neck}`} className={styles.kitTrim} fill="none" strokeWidth="4" strokeLinejoin="round" />
          </>
        )}
      </svg>
      <span className={styles.jerseyContent}>
        {item.number && <span className={styles.number}>{item.number}</span>}
      </span>
    </div>
  )
}
