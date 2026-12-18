// A workspace's card types written from the app (D-499 phase 3), apart from data/cards.ts so the type ops come with a
// workspace's card panel and the types window, never with the workspaces page.
import { runUi, runUiWith, settledWrite } from '../ops/firestore'
import { createCardType, deleteCardType, updateCardType, type UpdateCardTypeArgs } from '../ops/cardTypes'
import { changeCardType } from '../ops/retype'
import { typeWord } from '../model/cardTypes'
import { a } from '../model/words'
import type { Card } from '../model/cards'

// The same card, what carries over by label, the rest in its notes; one undo step. A refusal (a package, a card with
// parts…) is said in the toast.
export function changeType(wid: string, card: Card, to: string) {
  return settledWrite(runUi(wid, (ctx) => [changeCardType(ctx, { card: card.id, to })], { label: `make ${card.title || 'it'} ${a(typeWord(to))}` }), undefined)
}

// The card types window's writes (D-499 step 3.1): a type made by its name (its meaning said after), changed where it's
// shown, deleted; one undo step each. A refusal (a taken name, cards still of it) is said in the toast.
export function createType(wid: string, name: string): Promise<string | null> {
  return settledWrite(
    runUiWith(wid, `make the card type ${name}`, (ctx) => {
      const plan = createCardType(ctx, { name, meaningLater: true })
      return { plans: [plan], value: plan.writes[0].id as string }
    }, null),
    null,
  )
}

export function changeTypeDoc(wid: string, id: string, change: Omit<UpdateCardTypeArgs, 'type'>) {
  return settledWrite(runUi(wid, (ctx) => [updateCardType(ctx, { type: id, ...change })], { label: `change the card type ${typeWord(id)}` }), undefined)
}

export function removeType(wid: string, id: string) {
  return settledWrite(runUi(wid, (ctx) => [deleteCardType(ctx, { type: id })], { label: `delete the card type ${typeWord(id)}` }), undefined)
}
