// A card's type as a badge (D-409): a pill of its colour with the type's word in the page's ink, on a plane card, a
// package's band and a deck's sheets; `word={false}`, the pill alone (a timeline's bar, the no-day tray: no room for
// the word), its type said on hover. Its size follows the text it sits in. Anything else with a colour (a piece in a
// thread's head and rows, D-414) passes its own word and colour (`kind`, `tone`).
import type { AnyType } from '../../../model/cards'
import { CARD_TONE } from '../../../ui/foundation/cardTone'
import { findType } from '../../../model/cardTypes'
import { isOwnTypeId } from '../../../model/ownTypes'
import styles from './TypeBadge.module.css'

type Props = ({ type: AnyType; kind?: undefined; tone?: undefined } | { type?: undefined; kind: string; tone: string }) & {
  word?: boolean
  className?: string
}

export function TypeBadge({ type, kind, tone, word = true, className }: Props) {
  // A workspace's own type says its name, never its id (`ct-partner`, D-502); the six say their word as ever.
  const name = kind ?? (isOwnTypeId(type!) ? (findType(type!)?.name ?? type!) : type!)
  return (
    <span
      className={[styles.badge, className].filter(Boolean).join(' ')}
      style={{ ['--badge' as string]: tone ?? CARD_TONE[type!] }}
      data-card={type || tone?.startsWith('var(--type-') ? '' : undefined}
      data-word={word || undefined}
      title={word ? undefined : name}
      aria-label={word ? undefined : name}
    >
      {word ? name : null}
    </span>
  )
}
