// `card-deck` "Cards on a deck" (lessons.ts, D-349): a deck of Pazar's features by status, framed on `planned` and
// `building`. The hand takes "Pickup shelf opened with a QR code" from `planned` and drops it in `building`: it's
// counted there now, its column its status.
import { emptyKanban } from '../../data/tasks'
import { KANBAN_TEMPLATES } from '../../model/kanbanCards'
import { cardDeckScene } from '../fixtures/cardDeck'
import { piece } from '../fixtures/kit'

export default cardDeckScene('card-deck', {
  deck: piece('k-features', { kind: 'kanban', x: 0, y: 1550, w: 1500, h: 600, name: '08 Features by status', kanban: { ...emptyKanban(), ...KANBAN_TEMPLATES[1].setup() } }),
  card: 'f-qr',
  // The columns: no value, idea, planned, building, shipped.
  column: 2,
  to: 'building',
  change: { status: 'building' },
  says: 'its status is building',
})
