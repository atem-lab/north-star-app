// A deck of cards in focus, no HUD, and one of its cards taken by the hand from a column and dropped in another, with
// real pointer events (the deck's own lift and drop box): what `card-deck` and `card-type-lens` play. The field the
// columns are changes with it, the write shown with set().
import type { Card } from '../../data/cards'
import { K } from '../../views/workspace/deck/Kanban'
import { aim, cursor, find, onStage, set, wait, type Scene } from '../director'
import { base, type piece } from './kit'
import { view } from './o10'
import { NO_HUD, pageStyle } from './o12'
import { WID } from './pazar'

// Under the last card in a column.
const dropAt = (col: string) => () => {
  const el = find(`[data-ccol="${col}"]`)
  if (!el) return null
  const r = el.getBoundingClientRect()
  const last = [...el.querySelectorAll('[data-ccard]')].at(-1)?.getBoundingClientRect()
  return { x: r.left + r.width * 0.45, y: (last ? last.bottom : r.top) + 40 }
}

// `column`: the first one framed (0 is the leftmost); `to`: the column dropped in; `change`: the card after it.
type CardDeck = { deck: ReturnType<typeof piece>; more?: Partial<Scene['fixture']>; card: string; column: number; to: string; change: Partial<Card>; says: string }

export const cardDeckScene = (id: string, o: CardDeck): Scene => {
  const card = `[data-ccard="${o.card}"]`
  return {
    id,
    fixture: { ...base, ...o.more, pieces: [...base.pieces, o.deck] },
    view: 'focus',
    route: `/workspaces/${WID}?focus=${o.deck.id}`,
    size: [640, 400],
    length: 4800,
    poster: 4700,
    cursor: onStage(320, 370),
    setup: [pageStyle(id, NO_HUD)],
    steps: [
      // At 0, not in the setup: what the loop before left open, shut as it starts again, refits the piece as the stage
      // settles, and this comes after it.
      { at: 0, do: view(1.1, 20 - o.column * (K.col + K.gap) * 1.1, 16) },
      { at: 300, do: cursor.to(aim(card, 0.4, 0.5), 1000) },
      { do: wait(400) },
      { do: cursor.drag(aim(card, 0.4, 0.5), dropAt(o.to), 1700, set((ws) => ({ ...ws, cards: ws.cards.map((c) => (c.id === o.card ? { ...c, ...o.change } : c)) }), o.says)) },
      { do: wait(400) },
      { do: cursor.to(onStage(560, 360), 800) },
    ],
  }
}
