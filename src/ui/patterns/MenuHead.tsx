// What a menu is about, on its paper head (D-482, docs/specs/overlays.md §3): a thing's mark (a card's TypeBadge, a
// workspace's square of its colour), its name, and a line about it (its state, where it is). PromptPanel's `head`.
import type { CSSProperties, ReactNode } from 'react'
import styles from './MenuHead.module.css'

type Props = {
  name: ReactNode
  // A line under the name: its state, where it is, who's in it.
  meta?: ReactNode
  // Before the name: a card's TypeBadge; or `swatch`, a square of `tone` (a workspace's colour).
  mark?: ReactNode
  swatch?: string
}

export function MenuHead({ name, meta, mark, swatch }: Props) {
  return (
    <div className={styles.head} style={swatch ? ({ '--tone': swatch } as CSSProperties) : undefined} data-mark={mark || swatch ? '' : undefined}>
      {mark !== undefined && <span className={styles.mark}>{mark}</span>}
      {swatch && <span className={styles.swatch} aria-hidden />}
      <span className={styles.name}>{name}</span>
      {meta !== undefined && <span className={styles.meta}>{meta}</span>}
    </div>
  )
}
