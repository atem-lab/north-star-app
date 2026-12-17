// A card's type changed (D-499 step 3.5), apart from data/cards.ts so the type ops come with a workspace's card panel,
// never with the workspaces page.
import { runUi } from '../ops/firestore'
import { changeCardType } from '../ops/retype'
import { typeWord } from '../model/cardTypes'
import { a } from '../model/words'
import type { Card } from '../model/cards'

// The same card, what carries over by label, the rest in its notes; one undo step. A refusal (a package, a card with
// parts…) is said in the toast.
export function changeType(wid: string, card: Card, to: string) {
  return runUi(wid, (ctx) => [changeCardType(ctx, { card: card.id, to })], { label: `make ${card.title || 'it'} ${a(typeWord(to))}` })
}
