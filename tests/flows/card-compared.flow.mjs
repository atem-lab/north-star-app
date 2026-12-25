// Compared with (D-538, founder-bundle.md §8 step 1.4), in the real app on the situations' stage: a made type's list
// compared with features; a row matched to one in its card's panel, one undo step, its row saying `≈` it; the feature's
// panel lists the row matched to it, and `×` there unmatches it.
import { LUNCH, lunchFocus } from './seeds/lunch.mjs'

const SUPPLIER = { id: 'ct-supplier', name: 'Supplier', tone: 'sand', list: { one: 'Product', compares: 'feature' }, createdAt: 1 }
const SEED = {
  ...LUNCH,
  cardTypes: [SUPPLIER],
  cards: [{ id: 's-lenz', type: 'ct-supplier', pieceId: 'p-lunch', title: 'Bakery Lenz', x: 450, y: 100, values: {} }],
  features: [{ id: 'f-oat', pieceId: 'p-lunch', title: 'Oat rolls', x: 450, y: 300 }],
  items: [{ id: 'r-rolls', cardId: 's-lenz', list: 'rows', values: { name: 'Rolls' }, createdAt: 1 }],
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
const open = async (f, title) => {
  await f.until(`${title} is drawn`, async () => (await f.count(cardSel(f, title))) > 0, 10000)
  await (await f.page.$$(cardSel(f, title))).at(-1).click()
  await f.until(`${title} is open`, async () => (await view(f)).cardSelected === f.ids.cards[title], 5000)
  await f.tick(400)
}
// A panel section's words by its head, '' while it isn't drawn.
const section = (f, head) => f.read((h) => [...document.querySelectorAll('section > header h3')].find((e) => e.textContent.trim().toLowerCase() === h)?.closest('section')?.textContent ?? '', head)

export default [
  {
    name: 'a list compared with features: a row matched in its card’s panel (one undo step), the feature lists it, × unmatches',
    seed: SEED,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await open(f, 'Bakery Lenz')
      await f.click('[title="Open Rolls"]')
      await f.until('the row opens with its ≈ feature', async () => (await f.count('[aria-label="The feature Rolls matches"]')) > 0, 5000)
      const before = await steps(f)
      await f.click('[aria-label="The feature Rolls matches"]')
      await f.until('the features to match are listed', async () => (await f.count('[role=option]')) > 0, 5000)
      await f.read(() => [...document.querySelectorAll('[role=option]')].find((e) => /Oat rolls/.test(e.textContent))?.click())
      await f.until('the row is matched, one undo step', async () => (await steps(f)) === before + 1, 5000)
      await f.read(() => [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'close').at(-1)?.click())
      await f.until('its row says ≈ Oat rolls', async () => /≈ Oat rolls/.test(await section(f, 'products')), 5000)

      await f.key('Escape')
      await f.tick(300)
      await open(f, 'Oat rolls')
      await f.until('the feature lists the row matched to it', async () => /matched by/i.test(await section(f, 'tied to')) && /Bakery Lenz · Rolls/.test(await section(f, 'tied to')), 5000)
      await f.click('[title="Not a match"]')
      await f.until('× unmatches it', async () => !/Bakery Lenz · Rolls/.test(await section(f, 'tied to')), 5000)
      await undo(f)
      await f.until('⌘Z matches it again', async () => /Bakery Lenz · Rolls/.test(await section(f, 'tied to')), 5000)
    },
  },
]
