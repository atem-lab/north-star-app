// What is behind a number a card counts (D-536, docs/specs/card-abilities.md step 3): pressed, `14 requests` lists
// those fourteen beside it, in the right-click's look (a menu at the number, its paper head the count). A card picked
// is opened (its panel, selected where it stands); a row of a list opens the card that lists it.
import { cardName } from '../../../model/cardName'
import { typeDef } from '../../../model/cardTypes'
import type { Card } from '../../../model/cards'
import { rowName } from '../../../model/ownTypes'
import type { Counted } from '../../../model/counts'
import type { PromptEntry } from '../../../ui/foundation/promptModel'
import { CARD_TONE } from '../../../ui/foundation/cardTone'
import { ContextMenu } from '../../../ui/patterns/ContextMenu'
import { MenuHead } from '../../../ui/patterns/MenuHead'

type Props = {
  counted: Counted
  // The number's corner in client px, where the list opens.
  at: readonly [number, number]
  onPick: (card: Card) => void
  // A list's row picked: the card that lists it.
  onRows: () => void
  onClose: () => void
}

export function CountList({ counted, at, onPick, onRows, onClose }: Props) {
  // The type beside each only when they aren't all one.
  const mixed = new Set(counted.cards.map((c) => c.type)).size > 1
  const items: PromptEntry[] = counted.rows.length
    ? counted.rows.map((r) => ({ key: r.id, label: rowName(r) || 'a row with no name', onSelect: onRows }))
    : counted.cards.map((c) => ({ key: c.id, label: cardName(c), tone: CARD_TONE[c.type], hint: mixed ? typeDef(c.type).name.toLowerCase() : undefined, onSelect: () => onPick(c) }))
  return (
    <ContextMenu
      at={at}
      items={items}
      what={`${counted.value} ${counted.words}`}
      head={<MenuHead name={`${counted.value} ${counted.words}`} meta={counted.cards.length && counted.spec.what !== 'count' ? `from ${counted.cards.length} ${counted.cards.length === 1 ? 'card' : 'cards'}` : undefined} />}
      empty="none yet"
      onClose={onClose}
    />
  )
}
