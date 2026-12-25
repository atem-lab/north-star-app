// Judged on (D-538, founder-bundle.md §8 step 1.3), in the real app on the situations' stage: a made type judged on
// must-haves; one added in its card's panel, one undo step; a matrix of that type unfolds the card into its must-haves,
// a must-have scored and the card's cell reading from it, as a feature's (D-249).
import { LUNCH, lunchFocus } from './seeds/lunch.mjs'

const OFFER = { id: 'ct-offer', name: 'Offer', tone: 'gold', judged: true, createdAt: 1 }
const STEPS = [
  { id: 'no', glyph: '○', label: 'no', tone: 'dim' },
  { id: 'yes', glyph: '●', label: 'yes', tone: 'cyan' },
]
const SEED = {
  ...LUNCH,
  cardTypes: [OFFER],
  cards: [
    { id: 'o-box', type: 'ct-offer', pieceId: 'p-lunch', title: 'Lunch box', x: 450, y: 100, criteria: [{ id: 'noon', text: 'Ready by noon' }] },
    { id: 'o-soup', type: 'ct-offer', pieceId: 'p-lunch', title: 'Soup of the day', x: 450, y: 300 },
  ],
  pieces: [
    ...LUNCH.pieces,
    { id: 'm-musts', kind: 'matrix', x: 1300, y: 0, w: 900, h: 500, name: '03 Musts', matrix: { rows: { type: 'ct-offer', items: [], unfold: 'criteria', open: ['o-box'] }, cols: { items: [{ id: 'x', name: 'today' }] }, cell: 'scale', steps: STEPS } },
  ],
}

const cardSel = (f, title) => `[data-target="card:${f.ids.cards[title]}"]`
const view = (f) => f.read(() => window.__flow.stores.useCanvasView.getState())
const steps = (f) => f.read(() => window.__flow.stores.useHistory.getState().past.length)
const seeded = (f) => {
  if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
}
const undo = async (f) => {
  await f.page.keyboard.down('Meta')
  await f.page.keyboard.press('z')
  await f.page.keyboard.up('Meta')
}
// The words of the panel's `judged on` section, or '' while it isn't drawn.
const judgedOn = (f) => f.read(() => [...document.querySelectorAll('section > header h3')].find((e) => e.textContent.trim().toLowerCase() === 'judged on')?.closest('section')?.textContent ?? '')

export default [
  {
    name: 'a made type judged on must-haves: one added in its card’s panel, one undo step, ⌘Z takes it away',
    seed: SEED,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await f.until('Soup of the day is drawn', async () => (await f.count(cardSel(f, 'Soup of the day'))) > 0, 10000)
      await (await f.page.$$(cardSel(f, 'Soup of the day'))).at(-1).click()
      await f.until('Soup of the day is open', async () => (await view(f)).cardSelected === f.ids.cards['Soup of the day'], 5000)
      await f.tick(400)
      if (await judgedOn(f)) throw new Error('with none yet, the section waits in the Add row')
      const add = await f.page.evaluateHandle(() => [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === '+ criterion').at(-1))
      if (!(await add.evaluate((b) => !!b))) throw new Error('no `+ criterion` in the panel’s Add row')
      const before = await steps(f)
      await add.click()
      await f.tick(200)
      await f.page.keyboard.type('Hot when it comes')
      await f.key('Enter')
      await f.until('the must-have is listed', async () => /Hot when it comes/.test(await judgedOn(f)), 5000)
      if ((await steps(f)) !== before + 1) throw new Error(`adding one should be one undo step, it took ${(await steps(f)) - before}`)
      await f.key('Escape')
      await f.tick(200)
      await undo(f)
      await f.until('⌘Z takes it away', async () => !/Hot when it comes/.test(await judgedOn(f)), 5000)
    },
  },
  {
    name: 'a matrix of a judged type unfolds a card into its must-haves: one scored, the card’s cell reads from it',
    seed: SEED,
    open: (ids) => `/workspaces/${ids.wid}?focus=${ids.pieces['03 Musts']}`,
    async run(f) {
      seeded(f)
      const ROW = '[aria-label^="Ready by noon × today"]'
      const CARD = '[aria-label^="Lunch box × today"]'
      const says = (sel) => f.read((s) => document.querySelector(s)?.getAttribute('aria-label') ?? '', sel)
      await f.until('the must-have has a row of its own', async () => (await f.count(ROW)) > 0, 10000)
      await f.tick(1000)
      const [row, card] = [await says(ROW), await says(CARD)]
      const n = await steps(f)
      await f.click(ROW)
      await f.tick(100)
      await f.click(ROW)
      await f.until('the must-have is scored and the card’s cell reads from it', async () => (await says(ROW)) !== row && (await says(CARD)) !== card && (await steps(f)) === n + 1, 5000)
      await undo(f)
      await f.until('⌘Z clears both', async () => (await says(ROW)) === row && (await says(CARD)) === card, 5000)
    },
  },
]
