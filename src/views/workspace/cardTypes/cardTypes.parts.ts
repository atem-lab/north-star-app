// The card types' later code (D-458, docs/specs/loads.md).
import { part } from '../../../state/part'

// The card types window (D-499 step 3.1): the types on its paper, one in the middle, a live card on the right. Fetched
// the first time it's opened (the `+`'s `card types…`, a card's `edit its type…`, Settings). Its writes
// (data/cardTypes.ts) come with it: nothing else in the app makes or changes a type.
export const cardTypeWindow = part('card types: the window', 'opened', async () => {
  const [{ CardTypeWindow }, { changeTypeDoc, createType, removeType }] = await Promise.all([import('./CardTypeWindow'), import('../../../data/cardTypes')])
  return { CardTypeWindow, changeTypeDoc, createType, removeType }
}, {
  waits: { as: 'nothing' },
  fails: 'says',
})

// Its pages that bring types in: what the workspace is for (D-530, the bundles' types with it) and from the person's
// own library or another workspace (D-522), with keeping one in that library: fetched when one is opened or `keep` is
// pressed.
export const bringInPage = part('card types: bringing in', 'opened', async () => {
  const [{ BringTypesLive }, { UsesLive }, { keepType }] = await Promise.all([import('./BringTypesLive'), import('./UsesLive'), import('../../../data/myTypes')])
  return { BringTypesLive, UsesLive, keepType }
}, {
  waits: { as: 'soft', says: 'Card types coming', lines: 3 },
  fails: 'says',
})

// A card given another type, asked first (D-499 step 3.5, panels/RetypeWindow.tsx): fetched when a card's `change
// type` is pressed, the write with it: that window is the only thing that needs them.
export const retypeWindow = part('card types: changing a card’s type', 'opened', async () => {
  const [{ RetypeWindow }, { changeType }] = await Promise.all([import('../panels/RetypeWindow'), import('../../../data/retypeCard')])
  return { RetypeWindow, changeType }
}, {
  waits: { as: 'nothing' },
  fails: 'says',
})
