// A card type as a small card (D-499): its shape and colour with its sign on it, the type's square in the `+` menu (and
// the card types window's list). `def`: a type that isn't in this workspace (one to bring in, D-522). The only place a type's icon shows: a card's badge stays a word.
import type { CSSProperties } from 'react'
import { findType, type CardTypeDef } from '../../../model/cardTypes'
import { TypeIcon } from '../../../ui/primitives/TypeIcon'
import styles from './TypeMark.module.css'

export function TypeMark({ type, def: given }: { type: string; def?: undefined } | { type?: undefined; def: CardTypeDef }) {
  const def = given ?? findType(type)
  return (
    <span className={styles.mark} style={{ '--tone': def?.tone ?? 'var(--fg-dim)' } as CSSProperties} aria-hidden>
      <TypeIcon name={def?.icon ?? 'star'} />
    </span>
  )
}
