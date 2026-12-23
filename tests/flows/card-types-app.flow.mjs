// Card types, the user's test list (2026-12-23), what each does where a made type's cards are used across the app, not
// how it looks: a table of a made type (item 28), a deck of cards by its choice when that choice's value is renamed (29),
// the finder finding a made card by a field's value or a list row (32), and types brought in from another workspace of
// yours (35). In the real app on the situations' stage, as card-types-items.flow.mjs. A viewer (38) is a situation
// (cardTypesViewer.situation.ts: a flow is signed in as the owner); export and import (33) are unit tests.
import { LUNCH } from './seeds/lunch.mjs'

// Deal's stage values on purpose not in a → z order (`signed`, `new`, `met`), so sorting by the values' order and by
// their words differ; its prices so sorting by size and by text differ.
const DEAL = {
  id: 'ct-deal',
  name: 'Deal',
  tone: 'gold',
  fields: [
    { key: 'stage', label: 'Stage', kind: 'choice', options: ['signed', 'new', 'met'], show: 'face' },
    { key: 'price', label: 'Price', kind: 'number', show: 'face' },
    { key: 'city', label: 'City', kind: 'text', show: 'panel' },
  ],
  list: { one: 'need' },
  createdAt: 1,
}
const DEALS = {
  ...LUNCH,
  cardTypes: [DEAL],
  cards: [
    { id: 'd-acme', type: 'ct-deal', pieceId: 'p-lunch', title: 'Acme deal', x: 450, y: 100, values: { stage: 'signed', price: 1200, city: 'Wolfsburg' } },
    { id: 'd-globex', type: 'ct-deal', pieceId: 'p-lunch', title: 'Globex deal', x: 450, y: 300, values: { stage: 'new', price: 300 } },
    { id: 'd-initech', type: 'ct-deal', pieceId: 'p-lunch', title: 'Initech deal', x: 450, y: 500, values: { stage: 'met', price: 50 } },
  ],
  items: [{ id: 'n-invoice', cardId: 'd-globex', list: 'rows', values: { name: 'Quarterly invoicing' }, createdAt: 1 }],
}
// The same, with a deck of cards whose columns are Deal's stage.
const DECKED = {
  ...DEALS,
  pieces: [
    ...LUNCH.pieces,
    { id: 'k-deals', kind: 'kanban', x: 0, y: 900, w: 900, h: 500, name: '02 Deals', kanban: { cols: [{ id: 'todo', name: 'todo' }], holds: 'cards', colField: 'ct-deal:stage', source: { rules: [{ field: 'type', values: ['ct-deal'] }], items: [] } } },
  ],
}
// Another workspace of yours with types of its own: one named as one here (Deal), one not (Venue, with a field).
const ELSEWHERE = {
  name: 'Catering',
  pieces: [{ id: 'p-cater', kind: 'plane', x: 0, y: 0, w: 1200, h: 725, name: '01 Catering' }],
  cardTypes: [
    { id: 'ct-deal', name: 'Deal', tone: 'lime', createdAt: 1 },
    { id: 'ct-venue', name: 'Venue', tone: 'fuchsia', meaning: 'A hall we cook in.', fields: [{ key: 'seats', label: 'Seats', kind: 'number', show: 'face' }], createdAt: 2 },
  ],
  cards: [{ id: 'v-hall', type: 'ct-venue', pieceId: 'p-cater', title: 'Town hall', x: 100, y: 100, values: { seats: 200 } }],
}

const WINDOW = '[role=dialog]'
const MENU = '[data-learn="plus-menu"]'
const steps = (f) => f.read(() => window.__flow.stores.useHistory.getState().past.length)
const view = (f) => f.read(() => window.__flow.stores.useCanvasView.getState())
const seeded = (f) => {
  if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
}
const windowSays = (f) => f.read((sel) => [...document.querySelectorAll(sel)].map((d) => d.textContent).join(' '), WINDOW)
// A button (or an option) by its words, the last one drawn.
const press = async (f, words) => {
  const ok = await f.read((w) => {
    const b = [...document.querySelectorAll('button, [role=option], [role=tab], [role=radio], [role=menuitem]')].filter((e) => e.textContent.trim().toLowerCase() === w).at(-1)
    b?.click()
    return !!b
  }, words)
  if (!ok) throw new Error(`no "${words}" to press`)
  await f.tick(0)
}
const chord = async (f, key) => {
  await f.page.keyboard.down('Meta')
  await f.page.keyboard.press(key)
  await f.page.keyboard.up('Meta')
}
const undo = (f) => chord(f, 'z')
// An option in a group of options (the kit's Options) by the group's label and the option's value.
const option = (group, value) => `[aria-label="${group}"] [data-value="${value}"]`
const pick = async (f, group, value) => {
  await f.until(`${group} offers ${value}`, async () => (await f.count(option(group, value))) > 0, 5000)
  await f.click(option(group, value))
  await f.tick(200)
}
const preview = (f) => f.read(() => document.querySelector('[aria-label="Preview"]')?.textContent ?? '')

// A table's rows top to bottom, by what its cells in `col` say (`Acme deal, Price: 1,200` → the title).
const rowOrder = (f, col) =>
  f.read((c) => {
    const cells = [...document.querySelectorAll('[role=grid] [aria-label]')].filter((e) => e.getAttribute('aria-label').includes(`, ${c}: `))
    const seen = new Map()
    for (const e of cells) seen.set(e.getAttribute('aria-label').split(', ')[0], e.getBoundingClientRect().top)
    return [...seen].sort((a, b) => a[1] - b[1]).map(([t]) => t)
  }, col)
const cellSays = (f, title, col) =>
  f.read((t, c) => [...document.querySelectorAll('[role=grid] [aria-label]')].map((e) => e.getAttribute('aria-label')).find((l) => l.startsWith(`${t}, ${c}: `)) ?? '', title, col)
const head = async (f, words) => {
  const ok = await f.read((w) => {
    const b = [...document.querySelectorAll('[role=grid] button')].filter((e) => e.textContent.replace(/[↑↓]/g, '').trim() === w).at(-1)
    b?.click()
    return !!b
  }, words)
  if (!ok) throw new Error(`no head ${words}`)
  await f.tick(0)
}

export default [
  {
    name: "item 28 + → table… of a made type: its fields as columns, read only; a number sorts by size, a choice by its values' order; a rule by a choice's value narrows the rows",
    seed: DEALS,
    open: (ids) => `/workspaces/${ids.wid}`,
    async run(f) {
      seeded(f)
      await f.until('the + is there', async () => (await f.count('[aria-label="Add to the canvas"]')) > 0)
      await f.click('[aria-label="Add to the canvas"]')
      await f.tick(400)
      await f.click(`${MENU} [data-key="table"]`)
      await f.until('the wizard is open', async () => (await f.count('[aria-label="A new table"]')) > 0 || /Start from/.test(await f.read(() => document.body.textContent)), 5000)
      await f.tick(400)
      await pick(f, 'Start from', 'cards')
      await press(f, 'next')
      await f.tick(300)
      // Every card is a row until a rule narrows them: type is Deal, then its stage is signed or met.
      await pick(f, 'Add a rule on', 'type')
      await pick(f, 'type values', 'ct-deal')
      await f.until('three deals', async () => /3 rows/.test(await preview(f)), 3000)
      await pick(f, 'Add a rule on', 'ct-deal:stage')
      await pick(f, 'Stage values', 'signed')
      await pick(f, 'Stage values', 'met')
      await f.until('the rule by its stage leaves two', async () => /2 rows/.test(await preview(f)), 3000)
      await press(f, 'next')
      await f.tick(300)
      await pick(f, "Deal's fields as columns", 'ct-deal:stage')
      await pick(f, "Deal's fields as columns", 'ct-deal:price')
      const n = await steps(f)
      await press(f, 'make the table')
      await f.until('the table is made, one undo step', async () => (await steps(f)) === n + 1 && (await f.count('[role=grid]')) > 0, 10000)
      await f.until('it is in edit mode', async () => !!(await view(f)).editing.length)
      const id = (await view(f)).editing.at(-1)
      await f.go(`/workspaces/${f.ids.wid}?focus=${id}`)
      await f.until('the table is in focus', () => f.read(() => window.__flow.stores.useCanvasView.getState().focusArrived), 10000)
      await f.tick(800)
      // Its rows, narrowed by the rule: Globex (new) isn't one.
      await f.until('its two rows read Deal’s fields', async () => /1,?200/.test(await cellSays(f, 'Acme deal', 'Price')) && /met/.test(await cellSays(f, 'Initech deal', 'Stage')), 5000)
      if ((await rowOrder(f, 'Price')).includes('Globex deal')) throw new Error('a deal whose stage is new should not be a row')
      // Read only: a field's cell pressed and typed in changes nothing.
      const before = await steps(f)
      await f.click('[role=grid] [aria-label^="Acme deal, Price: "]')
      await f.page.keyboard.type('9')
      await f.key('Enter')
      await f.tick(600)
      await f.key('Escape')
      if ((await steps(f)) !== before || !/1,?200/.test(await cellSays(f, 'Acme deal', 'Price'))) throw new Error(`a card's field in a table is read only: ${await cellSays(f, 'Acme deal', 'Price')}`)
      // Sorted by Price: by size (50 before 1200; as text 1200 would come first).
      await head(f, 'Price')
      await f.until('by price, smallest first', async () => (await rowOrder(f, 'Price')).join() === 'Initech deal,Acme deal', 5000)
      await head(f, 'Price')
      await f.until('by price, largest first', async () => (await rowOrder(f, 'Price')).join() === 'Acme deal,Initech deal', 5000)
      // Sorted by Stage: by the values' order (signed before met; a → z would put met first).
      await head(f, 'Stage')
      await f.until("by stage, in its values' order", async () => (await rowOrder(f, 'Stage')).join() === 'Acme deal,Initech deal', 5000)
      await head(f, 'Stage')
      await f.until("by stage, the other way", async () => (await rowOrder(f, 'Stage')).join() === 'Initech deal,Acme deal', 5000)
    },
  },
  {
    name: "item 29 a deck by a made type's choice: that value renamed in the card types window (signed → Signed), its column says the new word and its card stays in it; one undo step, ⌘Z back",
    seed: DECKED,
    open: (ids) => `/workspaces/${ids.wid}?focus=${ids.pieces['01 Lunch']}`,
    async run(f) {
      seeded(f)
      const acme = f.ids.cards['Acme deal']
      const deck = `/workspaces/${f.ids.wid}?focus=${f.ids.pieces['02 Deals']}`
      const inCol = (col) => f.read((c, card) => !!document.querySelector(`[data-ccol="${c}"] [data-ccard="${card}"]`), col, acme)
      const colSays = (col) => f.read((c) => document.querySelector(`[data-ccol="${c}"]`)?.getAttribute('aria-label') ?? '', col)
      await f.until('the + is there', async () => (await f.count('[aria-label="Add to the plane"]')) > 0)
      await f.click('[aria-label="Add to the plane"]')
      await f.tick(400)
      await f.click(`${MENU} [data-key="types"]`)
      await f.until('the window is open on Deal', async () => (await view(f)).typesOpen === 'ct-deal' && (await f.count(`[aria-label="Stage's values"]`)) > 0, 10000)
      await f.tick(400)
      const n = await steps(f)
      await (await f.page.$$(`[aria-label="Stage's values"]`)).at(-1).click({ clickCount: 3 })
      await f.page.keyboard.type('Signed, new, met')
      await f.key('Enter')
      await f.until('renamed in one undo step', async () => (await steps(f)) === n + 1, 5000)
      if (/Take .* away\?/.test(await f.read(() => document.body.textContent))) throw new Error('a value written only differently should be renamed, not asked about')
      await f.key('Escape')
      await f.until('the window closed', async () => !(await view(f)).typesOpen)
      await f.tick(400)
      await f.go(deck)
      await f.until('the deck is in focus', () => f.read(() => window.__flow.stores.useCanvasView.getState().focusArrived), 10000)
      await f.until('Acme stands in the column now called Signed', async () => (await inCol('Signed')) && /^Signed,/.test(await colSays('Signed')), 5000)
      if (await f.count('[data-ccol="signed"]')) throw new Error('the old word should be no column')
      await undo(f)
      await f.until('⌘Z: the column is signed again, Acme in it', async () => (await inCol('signed')) && !(await f.count('[data-ccol="Signed"]')), 5000)
    },
  },
  {
    name: "item 32 ⌘F finds a made card by a field's value (a text in its panel, a number) and by its list's row; Enter closes it to go there",
    seed: DEALS,
    open: (ids) => `/workspaces/${ids.wid}?focus=${ids.pieces['01 Lunch']}`,
    async run(f) {
      seeded(f)
      const found = () => f.read(() => document.querySelector('#find-list')?.textContent ?? '')
      const find = async (words) => {
        const field = '[role=dialog] input'
        await f.until('its field', async () => (await f.count(field)) > 0, 5000)
        await (await f.page.$$(field)).at(-1).click({ clickCount: 3 })
        await f.page.keyboard.press('Backspace')
        await f.page.keyboard.type(words)
        await f.tick(500)
      }
      await f.until('the plane is drawn', async () => (await f.count(`[data-target="card:${f.ids.cards['Acme deal']}"]`)) > 0)
      await chord(f, 'f')
      await f.until('the finder is open', async () => (await f.count('#find-list')) > 0, 5000)
      await f.tick(400)
      await find('Wolfsburg')
      await f.until('Acme found by its city', async () => /Acme deal — city: Wolfsburg/i.test(await found()), 5000)
      await find('Quarterly invoic')
      await f.until('Globex found by its need', async () => /Globex deal — need: Quarterly invoicing/i.test(await found()), 5000)
      if (/Acme deal/.test(await found())) throw new Error(`only Globex has that need: ${await found()}`)
      await find('1200')
      await f.until('Acme found by its price', async () => /Acme deal — price: 1200/i.test(await found()), 5000)
      await find('Quarterly invoic')
      await f.until('Globex found again', async () => /Globex deal/.test(await found()), 5000)
      await f.key('Enter')
      await f.until('Enter closed the finder to go there', async () => (await f.count('#find-list')) === 0, 10000)
    },
  },
  {
    name: 'item 35 + bring types in, from a workspace: another of yours lists its own types, one named as one here already here, the other brought in with its field in one undo step; ⌘Z takes it away',
    seed: DEALS,
    open: (ids) => `/workspaces/${ids.wid}?focus=${ids.pieces['01 Lunch']}`,
    async run(f) {
      seeded(f)
      // A second workspace of the same person, made the way the first was.
      const other = await f.read((s) => window.__flow.seed(s), ELSEWHERE)
      if (other.skipped) throw new Error(`the second workspace's import dropped ${other.skipped}`)
      await f.until('the + is there', async () => (await f.count('[aria-label="Add to the plane"]')) > 0)
      await f.click('[aria-label="Add to the plane"]')
      await f.tick(400)
      await f.click(`${MENU} [data-key="types"]`)
      await f.until('the window is open', async () => !!(await view(f)).typesOpen && (await f.count(WINDOW)) > 0, 10000)
      await f.tick(400)
      await press(f, '+ bring types in')
      await f.tick(400)
      await press(f, 'a workspace')
      await f.until('Catering is the workspace offered', async () => /Catering/.test(await f.read(() => document.querySelector('[aria-label="Which workspace"]')?.textContent ?? '')), 10000)
      await f.until('its types are listed: Deals already here, Venues to bring', async () => {
        const said = (await windowSays(f)).replace(/\s+/g, ' ')
        return /Deals ?Already here/.test(said) && /Venues ?A hall we cook in/.test(said)
      }, 10000)
      if (await f.read(() => !!document.querySelector('[aria-label="Take Venues out of my types"]'))) throw new Error("another workspace's types are not yours to forget")
      const n = await steps(f)
      await press(f, 'bring in 1 type')
      await f.until('Venue is here, open, one undo step', async () => (await view(f)).typesOpen === 'ct-venue' && (await steps(f)) === n + 1, 10000)
      await f.until('with its field', () => f.read(() => !!document.querySelector('[aria-label="The field Seats"]')), 5000)
      // Deal here kept its own fields (the one there has none).
      await press(f, 'deals')
      await f.until("Deal here still has its Stage", () => f.read(() => !!document.querySelector('[aria-label="The field Stage"]')), 5000)
      await f.key('Escape')
      await f.until('the window closed', async () => !(await view(f)).typesOpen)
      await f.tick(600)
      await f.click('[aria-label="Add to the plane"]')
      await f.tick(400)
      await f.until('Venue is in the +', async () => (await f.count(`${MENU} [data-key="ct-venue"]`)) > 0, 5000)
      await f.key('Escape')
      await f.tick(400)
      await undo(f)
      await f.click('[aria-label="Add to the plane"]')
      await f.tick(400)
      await f.until('⌘Z took Venue away', async () => (await f.count(`${MENU} [data-key="ct-deal"]`)) > 0 && (await f.count(`${MENU} [data-key="ct-venue"]`)) === 0, 5000)
    },
  },
]
