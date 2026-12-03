// Reading may be partial, writing never is (D-458, state/whole.ts): a workspace opens on what the canvas draws and the
// rest (matrix cells, evidence, comparisons) comes a moment after; until it is here nothing may be written, because a
// delete or an undo decides from what is loaded. The flow stands in that moment (`?holdRest` keeps the rest back, dev
// only) and tries a delete: refused, with the reason said; then lets the rest come and deletes for real.
import { LUNCH } from './seeds/lunch.mjs'

const card = (f, title) => `[data-target="card:${f.ids.cards[title]}"]`
const shown = (f, title) => f.read((sel) => document.querySelectorAll(sel).length > 0, card(f, title))
const notice = (f) => f.read(() => window.__flow.stores.useHistory.getState().notice?.text ?? '')

export default {
  name: '5.1 a delete before the whole workspace is here is refused and says why; once it is here it goes through',
  seed: LUNCH,
  open: (ids) => `/workspaces/${ids.wid}?focus=${ids.pieces['01 Lunch']}&holdRest=1`,
  async run(f) {
    const greasy = 'Lunch is greasy and dear'
    await f.until('the card is drawn while the rest is held back', () => shown(f, greasy))
    await f.expect('the workspace is not whole yet', async () => !(await f.read(() => window.__flow.whole())))
    await f.click(card(f, greasy))
    await f.until("the card's panel opened", (s) => s.cardSelected === f.ids.cards[greasy])
    await f.click(card(f, greasy))
    await f.key('Delete')
    await f.tick(800)
    await f.expect('the card is still there', () => shown(f, greasy))
    await f.expect('the foot says the rest is still coming', async () => /still coming/.test(await notice(f)))
    await f.read(() => window.__flow.letRest())
    await f.until('the whole workspace is here', () => f.read(() => window.__flow.whole()))
    await f.click(card(f, greasy))
    await f.key('Delete')
    await f.until('the card is gone', async () => !(await shown(f, greasy)))
  },
}
