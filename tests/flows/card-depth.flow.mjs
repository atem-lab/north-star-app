// Cards that contain and count (D-536, docs/specs/card-abilities.md): a type's stage, money and what it counts, in the
// real app on the situations' stage. An account counts the deals linked to it: how many are open, what they're worth;
// a press on a number lists them, a press on one opens it (a deal lost isn't open).
import { LUNCH, lunchFocus } from './seeds/lunch.mjs'
import { closeBundles, editType, openBundles, openTypeIn } from './bundles.mjs'

const DEAL = {
  id: 'ct-deal',
  name: 'Deal',
  tone: 'gold',
  fields: [
    { key: 'stage', label: 'Stage', kind: 'choice', options: ['lead', 'proposal', 'won', 'lost'], show: 'face' },
    { key: 'worth', label: 'Worth', kind: 'money', show: 'face' },
  ],
  stage: { key: 'stage', means: { won: 'done', lost: 'stopped' } },
  createdAt: 1,
}
const ACCOUNT = {
  id: 'ct-account',
  name: 'Account',
  tone: 'lime',
  fields: [],
  counts: [
    { what: 'count', over: 'linked', of: 'ct-deal', open: true },
    { what: 'sum', over: 'linked', of: 'ct-deal', field: 'worth', open: true, words: 'in play' },
  ],
  createdAt: 2,
}
const SEED = {
  ...LUNCH,
  cardTypes: [DEAL, ACCOUNT],
  cards: [
    { id: 'a-acme', type: 'ct-account', pieceId: 'p-lunch', title: 'Acme', x: 450, y: 100, values: {} },
    { id: 'd-one', type: 'ct-deal', pieceId: 'p-lunch', title: 'Lunch for 40', x: 750, y: 100, values: { stage: 'proposal', worth: 18000 } },
    { id: 'd-two', type: 'ct-deal', pieceId: 'p-lunch', title: 'Friday breakfast', x: 750, y: 300, values: { stage: 'lead', worth: 2000 } },
    { id: 'd-old', type: 'ct-deal', pieceId: 'p-lunch', title: 'Old catering', x: 750, y: 500, values: { stage: 'lost', worth: 9000 } },
  ],
  edges: [
    ...LUNCH.edges,
    { id: 'e-1', fromId: 'd-one', toId: 'a-acme', kind: 'relates' },
    { id: 'e-2', fromId: 'd-two', toId: 'a-acme', kind: 'relates' },
    { id: 'e-3', fromId: 'd-old', toId: 'a-acme', kind: 'relates' },
  ],
}

const cardSel = (f, title) => `[data-target="card:${f.ids.cards[title]}"]`
const cardSays = (f, title) => f.read((sel) => ([...document.querySelectorAll(sel)].at(-1)?.textContent ?? '').replace(/\s+/g, ' '), cardSel(f, title))
const view = (f) => f.read(() => window.__flow.stores.useCanvasView.getState())


const steps = (f) => f.read(() => window.__flow.stores.useHistory.getState().past.length)
// A button, a choice's option or a menu row by its words, the last one drawn.
const press = async (f, words) => {
  const ok = await f.read((w) => {
    const b = [...document.querySelectorAll('button, [role=option], [role=tab], [role=radio], [role=menuitem]')].filter((e) => e.textContent.trim().toLowerCase() === w).at(-1)
    b?.click()
    return !!b
  }, words)
  if (!ok) throw new Error(`no "${words}" to press`)
  await f.tick(0)
}
const select = async (f, title) => {
  await (await f.page.$$(cardSel(f, title))).at(-1).click()
  await f.until(`${title} is open`, async () => (await view(f)).cardSelected === f.ids.cards[title], 5000)
  await f.tick(400)
}
const undo = async (f) => {
  await f.page.keyboard.down('Meta')
  await f.page.keyboard.press('z')
  await f.page.keyboard.up('Meta')
}
const acmeSays = (f, re, what) => f.until(`Acme says ${what}`, async () => re.test(await cardSays(f, 'Acme')), 5000)

export default [
  {
    name: 'an account counts the open deals linked to it and their worth; a number lists them, one opens',
    seed: SEED,
    open: lunchFocus,
    async run(f) {
      if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
      await f.until('Acme is drawn', async () => (await f.count(cardSel(f, 'Acme'))) > 0, 10000)
      await f.until('Acme counts its open deals', async () => /2 open deals/.test(await cardSays(f, 'Acme')), 5000)
      const said = await cardSays(f, 'Acme')
      if (!/€20K in play/.test(said)) throw new Error(`Acme should say €20K in play: ${said}`)
      if (!/€18K|€18,000/.test(await cardSays(f, 'Lunch for 40'))) throw new Error(`a deal says its worth as money: ${await cardSays(f, 'Lunch for 40')}`)
      // The number pressed lists the two open deals; one picked opens it.
      const pressed = await f.read((sel) => {
        const b = [...document.querySelectorAll(`${sel} button`)].filter((x) => /open deals/.test(x.textContent)).at(-1)
        b?.click()
        return !!b
      }, cardSel(f, 'Acme'))
      if (!pressed) throw new Error('no number to press on Acme')
      await f.until('the list of open deals', async () => (await f.count('[role=menuitem], [role=option]')) > 0, 5000)
      const listed = await f.read(() => [...document.querySelectorAll('[role=menuitem], [role=option]')].map((e) => e.textContent.trim()))
      if (listed.length !== 2 || listed.some((t) => /Old catering/.test(t))) throw new Error(`it should list the two open deals: ${listed.join(' | ')}`)
      await f.read(() => [...document.querySelectorAll('[role=menuitem], [role=option]')].find((e) => /Friday breakfast/.test(e.textContent))?.click())
      await f.until('Friday breakfast opened', async () => (await view(f)).cardSelected === f.ids.cards['Friday breakfast'], 5000)
    },
  },
  {
    name: 'a deal won in its panel leaves the open ones at once, one undo step back; money typed with its sign; the currency changed in Settings',
    seed: SEED,
    open: lunchFocus,
    async run(f) {
      if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
      await f.until('Acme is drawn', async () => (await f.count(cardSel(f, 'Acme'))) > 0, 10000)
      await acmeSays(f, /2 open deals.*€20K in play/, '2 open deals, €20K in play')
      // Won in its panel: the count and the sum follow, nothing written on Acme.
      await select(f, 'Friday breakfast')
      const before = await steps(f)
      await press(f, 'won')
      await acmeSays(f, /1 open deals.*€18K in play/, '1 open deals, €18K in play')
      if ((await steps(f)) !== before + 1) throw new Error(`winning a deal should be one undo step, it took ${(await steps(f)) - before}`)
      const face = await cardSays(f, 'Friday breakfast')
      if (!/won/.test(face) || /\d+d/.test(face)) throw new Error(`a won deal says its stage and no age: ${face}`)
      await undo(f)
      await acmeSays(f, /2 open deals.*€20K in play/, '2 open deals again')
      // Money typed with its sign, in the panel of the other deal.
      await select(f, 'Lunch for 40')
      const worth = (await f.page.$$('[aria-label="Worth"]')).at(-1)
      if (!worth) throw new Error('Lunch for 40 has no Worth field in its panel')
      await worth.click({ clickCount: 3 })
      await f.page.keyboard.type('3500 €')
      await f.key('Enter')
      await acmeSays(f, /€5,500 in play/, '€5,500 in play')
      // The workspace's currency changed in Settings: every money field says it.
      await f.key('Escape')
      await (await f.page.$$('[aria-label="Settings"]')).at(-1).click()
      await f.until('Settings is open', async () => (await f.count('[role=dialog]')) > 0, 10000)
      await f.tick(400)
      await press(f, 'general')
      await f.until('its currency', async () => (await f.count('[aria-label="What money is counted in"]')) > 0, 5000)
      await (await f.page.$$('[aria-label="What money is counted in"]')).at(-1).click()
      await f.tick(200)
      await press(f, 'usd')
      await f.key('Escape')
      await f.tick(300)
      await acmeSays(f, /\$5,500 in play/, '$5,500 in play')
    },
  },
  {
    name: "a count added in Bundles' type pane shows on the card at once; its stage ticked puts it by the badge with how long",
    seed: { ...SEED, cardTypes: [{ ...DEAL, stage: undefined }, { ...ACCOUNT, counts: [] }] },
    open: lunchFocus,
    async run(f) {
      if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
      await f.until('Acme is drawn', async () => (await f.count(cardSel(f, 'Acme'))) > 0, 10000)
      if (/deals/.test(await cardSays(f, 'Acme'))) throw new Error('Acme counts nothing yet')
      // Bundles beside the canvas (D-538 phase 2 step 5), so the card is in sight: Made here, Account, in edit.
      await openBundles(f, false)
      await openTypeIn(f, 'Made here', 'Account', 'ct-account')
      await editType(f, 'ct-account')
      await f.until('Account can count', async () => (await f.count('[data-type-pane="ct-account"] [data-count-add]')) > 0, 5000)
      await f.read(() => [...document.querySelectorAll('[data-type-pane="ct-account"] [data-count-add]')].at(-1).click())
      await f.tick(400)
      await acmeSays(f, /3 cards/, '3 cards (any linked card)')
      // Of deals only, the open ones.
      await (await f.page.$$('[aria-label="The type count 1 counts"]')).at(-1).click()
      await f.tick(200)
      await press(f, 'deals')
      await (await f.page.$$('[aria-label="Count 1 only open ones"]')).at(-1).click()
      // Deals have no stage yet, so none is closed: all three are open.
      await acmeSays(f, /3 open deals/, '3 open deals')
      // A deal's stage ticked: by its badge, each value meaning its place's (lost, the last, done), so Acme counts one fewer at once.
      // Back to them all (‹ twice), then Deal.
      await f.read(() => [...document.querySelectorAll('[data-learn="place-bundles"] button')].find((b) => b.textContent.trim().startsWith('‹'))?.click())
      await f.tick(200)
      await f.read(() => [...document.querySelectorAll('[data-learn="place-bundles"] button')].find((b) => b.textContent.trim().startsWith('‹'))?.click())
      await f.tick(200)
      await openTypeIn(f, 'Made here', 'Deal', 'ct-deal')
      await editType(f, 'ct-deal')
      await f.until('Deal in edit', async () => (await f.count('[aria-label="Stage is where deals are"]')) > 0, 10000)
      await (await f.page.$$('[aria-label="Stage is where deals are"]')).at(-1).click()
      await f.tick(400)
      const means = await f.read(() => [...document.querySelectorAll('[aria-label^="What "][aria-label$=" means"]')].filter((e) => e.getAttribute('aria-label') !== 'What it means').map((e) => `${e.getAttribute('aria-label')}=${e.textContent.trim()}`))
      if (means.length !== 4) throw new Error(`each of its four values has a meaning: ${means.join(' | ')}`)
      await acmeSays(f, /2 open deals/, '2 open deals once lost means stopped')
      await closeBundles(f)
      await f.tick(400)
      const face = await cardSays(f, 'Lunch for 40')
      if (!/^Deal\s*proposal/i.test(face)) throw new Error(`its stage stands by the badge: ${face}`)
    },
  },
]
