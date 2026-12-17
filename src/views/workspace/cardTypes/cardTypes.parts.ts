// The card types' later code (D-458, docs/specs/loads.md).
import { part } from '../../../state/part'

// The card types window (D-499 step 3.1): the types on its paper, one in the middle, a live card on the right. Fetched
// the first time it's opened (the `+`'s `card types…`, a card's `edit its type…`, Settings). Its writes are
// data/cardTypes.ts', which the workspace has already (a card's panel changes a card's type), so they aren't named here.
export const cardTypeWindow = part('card types: the window', 'opened', async () => {
  const { CardTypeWindow } = await import('./CardTypeWindow')
  return { CardTypeWindow }
}, {
  waits: { as: 'nothing' },
  fails: 'says',
})

// A card given another type, asked first (D-499 step 3.5, panels/RetypeWindow.tsx): fetched when a card's `change
// type` is pressed; its window is the only thing that needs it.
export const retypeWindow = part('card types: changing a card’s type', 'opened', async () => {
  const { RetypeWindow } = await import('../panels/RetypeWindow')
  return { RetypeWindow }
}, {
  waits: { as: 'nothing' },
  fails: 'says',
})
