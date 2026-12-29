// A card's face finished (D-538, founder-bundle.md §8 step 1.5), in the real app on the situations' stage: a made
// type's field put by the badge with a lamp and its cards made wide in the card types window, each one undo step; the
// card on the plane shows both, and ⌘Z takes the wide card back.
import { LUNCH, lunchFocus } from './seeds/lunch.mjs'

const DEAL = {
  id: 'ct-deal',
  name: 'Deal',
  tone: 'gold',
  fields: [
    { key: 'health', label: 'Health', kind: 'choice', options: ['on track', 'at risk'], show: 'face' },
    { key: 'owner', label: 'Owner', kind: 'text', show: 'face' },
  ],
  createdAt: 1,
}
const SEED = { ...LUNCH, cardTypes: [DEAL], cards: [{ id: 'd-acme', type: 'ct-deal', pieceId: 'p-lunch', title: 'Acme lunch', x: 600, y: 100, values: { health: 'at risk', owner: 'Ada' } }] }

const WINDOW = '[role=dialog]'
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
const cardSel = (f, title) => `[data-target="card:${f.ids.cards[title]}"]`
// A card's width on the screen against a customer's beside it (the same zoom): 1 a card's, 1.5 a wide one's.
const ratio = (f) =>
  f.read(
    (a, b) => {
      const w = (s) => [...document.querySelectorAll(s)].at(-1)?.getBoundingClientRect().width ?? 0
      return w(a) / w(b)
    },
    cardSel(f, 'Acme lunch'),
    cardSel(f, 'Office workers'),
  )
// What the card's head says beside its badge, lit as a lamp or not.
const lamp = (f) => f.read((s) => [...document.querySelectorAll(`${s} [data-meaning]`)].at(-1)?.textContent.trim() ?? '', cardSel(f, 'Acme lunch'))
const pick = async (f, select, option) => {
  await (await f.page.$$(`[aria-label="${select}"]`)).at(-1).click()
  await f.until(`${select} lists its options`, async () => (await f.count('[role=option]')) > 0, 3000)
  const found = await f.read((o) => {
    const el = [...document.querySelectorAll('[role=option]')].find((e) => e.textContent.trim() === o)
    el?.click()
    return !!el
  }, option)
  if (!found) throw new Error(`${select} has no ${option}`)
}

export default [
  {
    name: "a made type's field by the badge with a lamp and its cards wide, each one undo step; the plane shows both; ⌘Z takes the width back",
    seed: SEED,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await f.until('the deal is drawn', async () => (await f.count(cardSel(f, 'Acme lunch'))) > 0 && (await f.count(cardSel(f, 'Office workers'))) > 0, 10000)
      const before = await ratio(f)
      if (Math.abs(before - 1) > 0.05) throw new Error(`a deal starts a card's width, it is ${before.toFixed(2)}`)
      if (await lamp(f)) throw new Error('no lamp before a field is put by the badge')
      await (await f.page.$$(cardSel(f, 'Acme lunch'))).at(-1).click({ button: 'right' })
      await f.tick(400)
      await f.until('its menu offers edit its type…', async () => (await f.count('[role=menu] [data-key="type"]')) > 0)
      await f.click('[role=menu] [data-key="type"]')
      // Bundles as the page, Deal picked, being changed (D-538 phase 2 step 4).
      await f.until('Bundles is open on Deal, in edit', async () => (await f.count('[data-type-pane="ct-deal"][data-editing] [aria-label="Where Health shows"]')) > 0, 10000)
      // The page arrives (its edge travels to the window's) before what's on it is used: a menu opened sooner shuts.
      await f.tick(1500)

      let n = await steps(f)
      await pick(f, 'Where Health shows', 'by the badge')
      await f.until('Health is by the badge, with a look to pick', async () => (await f.count('[aria-label="How Health looks"]')) > 0, 5000)
      await f.until('putting it by the badge is one undo step', async () => (await steps(f)) === n + 1, 5000)
      n = await steps(f)
      await pick(f, 'How Health looks', 'with a lamp')
      await f.until('its look is one more step', async () => (await steps(f)) === n + 1, 5000)
      n = await steps(f)
      await f.click('[aria-label="Deal cards wide"]')
      await f.until('wide is one more step', async () => (await steps(f)) === n + 1, 5000)

      await (await f.page.$$('[aria-label="Close Bundles"]')).at(-1).click()
      await f.until('Bundles closed', async () => (await f.count('[data-type-pane]')) === 0, 5000)
      await f.until('the card has a lamp by its badge', async () => (await lamp(f)) === 'at risk', 5000)
      await f.until('the card is half as wide again', async () => Math.abs((await ratio(f)) - 1.5) < 0.05, 5000)
      await undo(f)
      await f.until('⌘Z takes the width back, the lamp stays', async () => Math.abs((await ratio(f)) - 1) < 0.05 && (await lamp(f)) === 'at risk', 5000)
    },
  },
]
