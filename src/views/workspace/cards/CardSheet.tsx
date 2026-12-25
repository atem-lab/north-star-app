// A card on a deck (D-252, D-268, D-358, D-409): a sheet as a task's, on the bare card face lightly tinted in its type. Its
// type a badge and its priority on top, its title (Inter, up to three lines), then how sure we are (`◆ high`, `! broken`
// magenta) and the values it has other than the columns' own.
import { valueText } from '../../../model/values'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { Card } from '../../../data/cards'
import { typeCan, typeDef, typeWord } from '../../../model/cardTypes'
import { ownRef, ownValue } from '../../../model/cardFields'
import { CARD_TONE } from '../../../ui/foundation/cardTone'
import { cardName } from '../../../model/cardName'
import { isOwnTypeId } from '../../../model/ownTypes'
import { CardFace } from './CardFace'
import { PriorityChip } from './PriorityChip'
import { TypeBadge } from './TypeBadge'
import styles from './Sheet.module.css'

export type Sure = 'high' | 'medium' | 'low' | 'broken'

type Props = {
  card: Card
  // The columns' field, and its rows' (D-269): left off the sheet, the board says them.
  field: string
  rowField?: string
  sure?: Sure
  finished: boolean
  selected: boolean
  live: boolean
  lifted?: boolean
  className?: string
  onPointerDown?: (e: ReactPointerEvent<HTMLElement>) => void
  onClick?: () => void
}

function ownShown(card: Card, shown: (f: string) => boolean): string[] {
  const def = typeDef(card.type)
  return def.face.rows
    .flatMap((k) => {
      const v = shown(ownRef(def.id, k)) ? ownValue(card, ownRef(def.id, k)) : undefined
      const f = def.fields.find((x) => x.key === k)!
      return v === undefined ? [] : [`${f.label.toLowerCase()} ${valueText(f.kind, v)}`]
    })
    .slice(0, 2)
}

export function CardSheet({ card, field, rowField, sure, finished, selected, live, lifted, className, onPointerDown, onClick }: Props) {
  const shown = (f: string) => f !== field && f !== rowField
  const rest = [
    // A type tested with evidence shows its validation; another, its own status field (a feature's, D-499).
    shown('status') ? (typeCan(card.type, 'status') ? card.validation : card.status) : undefined,
    shown('impact') && card.impact ? `impact ${card.impact}` : undefined,
    shown('effort') && card.effort ? `effort ${card.effort}` : undefined,
    // A workspace's own type: the fields its face shows, the first two with a value (D-499 phase 8).
    ...(isOwnTypeId(card.type) ? ownShown(card, shown) : []),
  ].filter(Boolean)
  return (
    <CardFace
      className={[styles.sheet, className].filter(Boolean).join(' ')}
      tone={CARD_TONE[card.type]}
      tint
      bare
      selected={selected}
      finished={finished}
      lifted={lifted}
      marks={live && !lifted}
      peersOf={card.id}
      button={live && !lifted}
      label={`${typeWord(card.type)}: ${cardName(card)}`}
      data-sheet
      data-card
      data-ccard={card.id}
      onPointerDown={onPointerDown}
      onClick={onClick}
      onKeyDown={live && onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
    >
      <span className={styles.head}>
        <TypeBadge type={card.type} />
        <span className={styles.push} />
        {shown('priority') && card.priority && <PriorityChip priority={card.priority} />}
      </span>
      <span className={styles.title}>{cardName(card)}</span>
      {(sure || rest.length > 0) && (
        <span className={styles.meta}>
          {sure && (
            <span className={styles.sure} data-level={sure} title={sure === 'broken' ? 'something it rests on is invalidated' : `confidence ${sure}, from the status of what it rests on`}>
              {sure === 'broken' ? '! broken' : `◆ ${sure}`}
            </span>
          )}
          <span className={styles.push} />
          {rest.join(' · ')}
        </span>
      )}
    </CardFace>
  )
}
