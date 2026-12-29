// The card types' later code (D-458, docs/specs/loads.md).
import { part } from '../../../state/part'

// A card given another type, asked first (D-499 step 3.5, panels/RetypeWindow.tsx): fetched when a card's `change
// type` is pressed, the write with it: that window is the only thing that needs them.
export const retypeWindow = part('card types: changing a card’s type', 'opened', async () => {
  const [{ RetypeWindow }, { changeType }] = await Promise.all([import('../panels/RetypeWindow'), import('../../../data/retypeCard')])
  return { RetypeWindow, changeType }
}, {
  waits: { as: 'nothing' },
  fails: 'says',
})
