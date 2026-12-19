// `card-deck` "Your own types too" (lessons.ts, D-499 phase 8): a deck of the workspace's own Partners by their stage,
// framed on `talking` and `signed`. The hand takes Corner kiosk from `talking` and drops it in `signed`: its stage is
// signed.
import type { AnyType, Card } from '../../data/cards'
import { emptyKanban } from '../../data/tasks'
import { cardDeckScene } from '../fixtures/cardDeck'
import { base, PARTNER, piece } from '../fixtures/kit'
import { P } from '../fixtures/pazar'

const partner = (n: number, title: string, stage: string): Card => ({ id: `k-partner-${n}`, type: PARTNER.id as AnyType, pieceId: P.lunch, title, x: 0, y: 2000 + n * 125, values: { stage } })

export default cardDeckScene('card-type-lens', {
  deck: piece('k-partners', {
    kind: 'kanban', x: 0, y: 1550, w: 1100, h: 600, name: '08 Partners',
    kanban: { ...emptyKanban(), holds: 'cards', colField: 'ct-partner:stage', source: { rules: [{ field: 'type', values: [PARTNER.id] }], items: [] } },
  }),
  more: { cardTypes: [PARTNER], cards: [...base.cards, partner(0, 'Corner kiosk', 'talking'), partner(1, 'Courier co-op', 'talking'), partner(2, 'City food fund', 'signed')] },
  card: 'k-partner-0',
  // The columns: no value, talking, signed.
  column: 1,
  to: 'signed',
  change: { values: { stage: 'signed' } },
  says: 'its stage is signed',
})
