// A workspace's card types written from the app (D-499 phase 3), apart from data/cards.ts so the type ops come with the
// types window (cardTypes.parts.ts), never with the workspaces page.
import { runUi, runUiWith, settledWrite } from '../ops/firestore'
import { createCardType, deleteCardType, updateCardType, type UpdateCardTypeArgs } from '../ops/cardTypes'
import { typeWord } from '../model/cardTypes'

// A type's writes from Bundles' place (D-499 step 3.1; the card types window's until D-538 phase 2 step 5): a type made by its name (its meaning said after), changed where it's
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
