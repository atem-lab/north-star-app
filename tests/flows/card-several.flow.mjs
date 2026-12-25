// Several values and a web address as fields of a made type (D-538, founder-bundle.md §8 step 1.1), in the real app on
// the situations' stage: ticked among its values and typed freely in the card's panel, each one undo step, said on the
// face; an address typed short and kept whole; the plane's filter narrowing by several values.
import { LUNCH, lunchFocus } from './seeds/lunch.mjs'

const LEAD = {
  id: 'ct-lead',
  name: 'Lead',
  tone: 'fuchsia',
  fields: [
    { key: 'channels', label: 'Channels', kind: 'choices', options: ['email', 'phone', 'events'], show: 'face' },
    { key: 'markets', label: 'Markets', kind: 'choices', show: 'face' },
    { key: 'site', label: 'Site', kind: 'link', show: 'panel' },
  ],
  createdAt: 1,
}
const SEED = {
  ...LUNCH,
  cardTypes: [LEAD],
  cards: [
    { id: 'l-lenz', type: 'ct-lead', pieceId: 'p-lunch', title: 'Bakery Lenz', x: 450, y: 100, values: { channels: ['email'], markets: ['Germany'] } },
    { id: 'l-grocer', type: 'ct-lead', pieceId: 'p-lunch', title: 'Grocer', x: 750, y: 100, values: { channels: ['phone', 'events'], markets: ['US'] } },
  ],
}

const cardSel = (f, title) => `[data-target="card:${f.ids.cards[title]}"]`
const cardSays = (f, title) => f.read((sel) => ([...document.querySelectorAll(sel)].at(-1)?.textContent ?? '').replace(/\s+/g, ' '), cardSel(f, title))
const view = (f) => f.read(() => window.__flow.stores.useCanvasView.getState())
const steps = (f) => f.read(() => window.__flow.stores.useHistory.getState().past.length)
// A button or option by its words (or its label), the last one drawn.
const press = async (f, words, within = 'body') => {
  const ok = await f.read((w, scope) => {
    const said = (e) => e.textContent.replace(/\s+/g, ' ').trim().toLowerCase()
    const b = [...document.querySelectorAll(`${scope} button, ${scope} [role=option], ${scope} [role=checkbox], ${scope} [role=menuitem], ${scope} [role=menuitemcheckbox]`)].filter((e) => said(e) === w || said(e).replace(/^\+ ?/, '') === w.replace(/^\+ ?/, '') || e.getAttribute('aria-label')?.toLowerCase() === w).at(-1)
    b?.click()
    return !!b
  }, words, within)
  if (!ok) throw new Error(`no "${words}" to press`)
  await f.tick(0)
}
const select = async (f, title) => {
  await (await f.page.$$(cardSel(f, title))).at(-1).click()
  await f.until(`${title} is open`, async () => (await view(f)).cardSelected === f.ids.cards[title], 5000)
  await f.tick(400)
}
const says = (f, title, re, what) => f.until(`${title} says ${what}`, async () => re.test(await cardSays(f, title)), 5000)

export default [
  {
    name: 'several values ticked and typed in the panel, each one undo step, said on the face; an address kept whole',
    seed: SEED,
    open: lunchFocus,
    async run(f) {
      if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
      await f.until('Bakery Lenz is drawn', async () => (await f.count(cardSel(f, 'Bakery Lenz'))) > 0, 10000)
      await says(f, 'Bakery Lenz', /email/, 'email')
      await select(f, 'Bakery Lenz')
      // Ticked among its values: one more, kept in the type's order.
      let before = await steps(f)
      await press(f, 'phone', '[role=group][aria-label="Channels"]')
      await says(f, 'Bakery Lenz', /email, phone/, 'email, phone')
      if ((await steps(f)) !== before + 1) throw new Error(`a value ticked should be one undo step, it took ${(await steps(f)) - before}`)
      // Typed freely, as a tag is.
      before = await steps(f)
      await press(f, '+ markets')
      await f.until('a field for a market', async () => (await f.count('input[aria-label="Markets"]')) > 0, 5000)
      await f.page.keyboard.type('France')
      await f.key('Enter')
      await says(f, 'Bakery Lenz', /Germany, France/, 'Germany, France')
      if ((await steps(f)) !== before + 1) throw new Error(`a word added should be one undo step, it took ${(await steps(f)) - before}`)
      await f.key('Escape')
      await f.tick(200)
      // An address typed short is kept whole, `open` beside it going there in a new tab.
      // Empty, it waits in the panel's Add row.
      await press(f, '+ site')
      await f.until('a field for the site', async () => (await f.count('[aria-label="Site"]')) > 0, 5000)
      const site = (await f.page.$$('[aria-label="Site"]')).at(-1)
      if (!site) throw new Error('Bakery Lenz has no Site field in its panel')
      await site.click()
      await f.page.keyboard.type('lenz.de')
      await f.key('Enter')
      await f.until('the site kept whole', async () => (await f.read(() => [...document.querySelectorAll('a')].some((a) => a.getAttribute('href') === 'https://lenz.de/' && a.target === '_blank'))), 5000)
      // Not an address: refused, what was there stays.
      await site.click({ clickCount: 3 })
      await f.page.keyboard.type('not an address')
      await f.key('Enter')
      await f.tick(600)
      const kept = await f.read(() => [...document.querySelectorAll('a')].some((a) => a.getAttribute('href') === 'https://lenz.de/'))
      if (!kept) throw new Error('a refused address should leave the one kept')
    },
  },
  {
    name: "the plane's filter narrows by several values: a card stays when any of its values is picked",
    seed: SEED,
    open: lunchFocus,
    async run(f) {
      if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
      await f.until('both leads are drawn', async () => (await f.count(cardSel(f, 'Bakery Lenz'))) > 0 && (await f.count(cardSel(f, 'Grocer'))) > 0, 10000)
      await f.tick(1000)
      await f.read(() => [...document.querySelectorAll('[role=toolbar][data-at="foot"] button')].find((b) => b.getAttribute('aria-label') === 'filter').click())
      await f.until('the filter is open', async () => (await f.count('[aria-label="Only leads with these in Channels"]')) > 0, 5000)
      const markets = await f.read(() => [...document.querySelectorAll('[aria-label="Only leads with these in Markets"] [role=menuitemcheckbox]')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()))
      if (!markets.some((m) => /Germany/.test(m)) || !markets.some((m) => /US/.test(m))) throw new Error(`the markets in use are listed: ${markets.join(' | ')}`)
      // A row reads its value then how many hold it (`events 1`).
      const picked = await f.read(() => {
        const row = [...document.querySelectorAll('[aria-label="Only leads with these in Channels"] [role=menuitemcheckbox]')].find((e) => /^events/.test(e.textContent.trim()))
        row?.click()
        return !!row
      })
      if (!picked) throw new Error('no events row in the Channels filter')
      // A card the filter leaves out isn't drawn on the plane at all (PlaneCards).
      await f.until('Bakery Lenz is filtered out', async () => (await f.count(cardSel(f, 'Bakery Lenz'))) === 0, 5000)
      if (!(await f.count(cardSel(f, 'Grocer')))) throw new Error('Grocer holds events, so it stays')
    },
  },
]
