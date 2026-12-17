// The card types window's later code (D-458, docs/specs/loads.md).
import { part } from '../../../state/part'

// The card types window (D-499 step 3.1): the types on its paper, one in the middle, a live card on the right. Fetched
// the first time it's opened (the `+`'s `card types…`, a card's `edit its type…`); its writes are data/cardTypes.ts'.
export const cardTypeWindow = part('card types: the window', 'opened', async () => {
  const [{ CardTypeWindow }, { createType, changeTypeDoc, removeType }] = await Promise.all([import('./CardTypeWindow'), import('../../../data/cardTypes')])
  return { CardTypeWindow, createType, changeTypeDoc, removeType }
}, {
  waits: { as: 'nothing' },
  fails: 'says',
})
