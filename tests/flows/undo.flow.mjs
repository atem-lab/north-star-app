// Undo and redo (D-046) in the real app, on the situations' stage (Firebase in memory): what's deleted comes back whole with ⌘Z and goes again with
// ⇧⌘Z. The writes go to Firestore and back through its listeners, so the flow waits for each to land (`f.until`).
import { LUNCH, lunchFocus } from './seeds/lunch.mjs'

const card = (f, title) => `[data-target="card:${f.ids.cards[title]}"]`
const shown = (f, title) => f.read((sel) => document.querySelectorAll(sel).length > 0, card(f, title))
const mod = async (f, key, shift = false) => {
  await f.page.keyboard.down('Meta')
  if (shift) await f.page.keyboard.down('Shift')
  await f.page.keyboard.press(key)
  if (shift) await f.page.keyboard.up('Shift')
  await f.page.keyboard.up('Meta')
}

export default [
  {
    name: '4.1 a card deleted with Delete comes back with ⌘Z, and goes again with ⇧⌘Z',
    seed: LUNCH,
    open: lunchFocus,
    async run(f) {
      const greasy = 'Lunch is greasy and dear'
      await f.until('the card is drawn', () => shown(f, greasy))
      await f.click(card(f, greasy))
      await f.until("the card's panel opened", (s) => s.cardSelected === f.ids.cards[greasy] && s.columns.length === 1)
      // The keyboard on the plane, not in the panel (a key there is the panel's).
      await f.click(card(f, greasy))
      await f.key('Delete')
      await f.until('the card is gone', async () => !(await shown(f, greasy)))
      await mod(f, 'z')
      await f.until('⌘Z brought it back', () => shown(f, greasy))
      await mod(f, 'z', true)
      await f.until('⇧⌘Z took it away again', async () => !(await shown(f, greasy)))
    },
  },
]
