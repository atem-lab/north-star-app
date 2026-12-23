// Cards that contain and count (D-536, docs/specs/card-abilities.md): a type's stage, money and what it counts, in the
// real app on the situations' stage. An account counts the deals linked to it: how many are open, what they're worth;
// a press on a number lists them, a press on one opens it (a deal lost isn't open).
import { LUNCH, lunchFocus } from './seeds/lunch.mjs'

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
]
