// A card type as a small card (D-499): its shape and colour with its sign on it, the type's square in the `+` menu (and
// the card types window's list). The only place a type's icon shows: a card's badge stays a word.
import type { CSSProperties } from 'react'
import { findType } from '../../../model/cardTypes'
import { TypeIcon } from '../../../ui/primitives/TypeIcon'
import styles from './TypeMark.module.css'

export function TypeMark({ type }: { type: string }) {
  const def = findType(type)
  return (
    <span className={styles.mark} style={{ '--tone': def?.tone ?? 'var(--fg-dim)' } as CSSProperties} aria-hidden>
      <TypeIcon name={def?.icon ?? 'star'} />
    </span>
  )
}
