// Card types made by people (D-499 step 3.1; docs/specs/card-types.md §9, step 3.7) in the real app, on the situations'
// stage (Firebase in memory): Bundles' `Made here` names a new type (D-538 phase 2 step 5: the card types window is
// gone), it joins the `+`, a card of it is made and named as the six's are and ⌘Z takes it away; a card's right-click
// `edit its type…` opens Bundles on its type; a card's type changed on a workspace kept in `cards` (as every live one is, D-499's move), one undo step
// that ⌘Z takes back.
import { LUNCH, lunchFocus } from './seeds/lunch.mjs'
import { bundlesSays, closeBundles, editType, newType, openBundle, openBundles, openTypeIn, pressIn } from './bundles.mjs'

// Phase 4 (card-types.md §9, 4.4): Lunch with a made type that holds cards (Crew) and one with a list inside
// (Supplier), a card of each on 01 Lunch.
const CREW = { id: 'ct-crew', name: 'Crew', tone: 'lime', holds: true, fields: [], createdAt: 1 }
const SUPPLIER = { id: 'ct-supplier', name: 'Supplier', tone: 'sand', fields: [], list: { one: 'Product', many: 'Products', fields: [{ key: 'price', label: 'Price', kind: 'number' }] }, createdAt: 2 }
const ABLE = {
  ...LUNCH,
  cardTypes: [CREW, SUPPLIER],
  cards: [
    { id: 'w-crew', type: 'ct-crew', pieceId: 'p-lunch', title: 'Kitchen crew', x: 600, y: 100, values: {} },
    { id: 'w-lenz', type: 'ct-supplier', pieceId: 'p-lunch', title: 'Bakery Lenz', x: 600, y: 400, values: {} },
  ],
}
// Phase 8: a type with a choice and a list, two cards of it, and a deck and a matrix that read it.
const DEAL = { id: 'ct-deal', name: 'Deal', tone: 'gold', fields: [{ key: 'stage', label: 'Stage', kind: 'choice', options: ['first call', 'signed'] }], list: { one: 'need' }, createdAt: 3 }
const LENSES = {
  ...LUNCH,
  cardTypes: [DEAL],
  cards: [
    { id: 'd-library', type: 'ct-deal', pieceId: 'p-lunch', title: 'City library', x: 600, y: 100, values: { stage: 'first call' } },
    { id: 'd-nord', type: 'ct-deal', pieceId: 'p-lunch', title: 'Studio Nord', x: 600, y: 300, values: { stage: 'signed' } },
  ],
  items: [{ id: 'n-invoice', cardId: 'd-library', list: 'rows', values: { name: 'One invoice' }, createdAt: 1 }],
  pieces: [
    ...LUNCH.pieces,
    { id: 'k-deals', kind: 'kanban', x: 0, y: 900, w: 900, h: 500, name: '02 Deals', kanban: { cols: [{ id: 'todo', name: 'todo' }], holds: 'cards', colField: 'ct-deal:stage', source: { rules: [{ field: 'type', values: ['ct-deal'] }], items: [] } } },
    { id: 'm-fit', kind: 'matrix', x: 1300, y: 0, w: 900, h: 500, name: '03 Fit', matrix: { rows: { type: 'ct-deal', items: [], unfold: 'list', open: ['d-library'] }, cols: { items: [{ id: 'x', name: 'today' }] }, cell: 'scale', steps: [{ id: 'no', glyph: '○', label: 'no', tone: 'dim' }, { id: 'yes', glyph: '●', label: 'yes', tone: 'cyan' }] } },
  ],
}
// D-523: a type with a plan and one others are for, a card of each, and a priorities deck that takes the first.
const PLANNED = {
  ...LUNCH,
  cardTypes: [
    { id: 'ct-project', name: 'Project', tone: 'lime', plan: true, createdAt: 1 },
    { id: 'ct-segment', name: 'Segment', tone: 'fuchsia', role: 'who', createdAt: 2 },
  ],
  cards: [
    { id: 'j-oven', type: 'ct-project', pieceId: 'p-lunch', title: 'A second oven', x: 600, y: 100, values: { impact: 'high', effort: 'S' } },
    { id: 'g-night', type: 'ct-segment', pieceId: 'p-lunch', title: 'Night shift', x: 600, y: 300 },
  ],
  pieces: [
    ...LUNCH.pieces,
    { id: 'k-first', kind: 'kanban', x: 0, y: 900, w: 1200, h: 700, name: '02 First', kanban: { cols: [{ id: 'todo', name: 'todo' }], holds: 'cards', colField: 'effort', rowField: 'impact', source: { rules: [{ field: 'type', values: ['feature', 'ct-project'] }], items: [] } } },
  ],
}
// D-525: a type like a competitor, with a card that lists no feature yet.
const ALIKE = {
  ...LUNCH,
  cardTypes: [{ id: 'ct-substitute', name: 'Substitute', tone: 'sand', role: 'rival', createdAt: 1 }],
  cards: [{ id: 's-phone', type: 'ct-substitute', pieceId: 'p-lunch', title: 'Calling the kitchen', x: 600, y: 100 }],
}
const PANEL = 'aside[role=dialog]'
const panelSays = (f, words) => f.read((sel, w) => [...document.querySelectorAll(sel)].at(-1)?.textContent.includes(w) ?? false, PANEL, words)
// A card's panel by a press on it; an unfolded holder only on its band, as a package.
const openPanel = async (f, title, part = '') => {
  const card = `[data-target="card:${f.ids.cards[title]}"]${part}`
  await f.until(`${title} is drawn`, async () => (await f.count(card)) > 0)
  await (await f.page.$$(card)).at(-1).click()
  await f.until(`${title}'s panel`, () => panelSays(f, title), 5000)
  await f.tick(400)
}
const undo = async (f) => {
  await f.page.keyboard.down('Meta')
  await f.page.keyboard.press('z')
  await f.page.keyboard.up('Meta')
}

const PLUS = '[aria-label="Add to the plane"]'
const MENU = '[data-learn="plus-menu"]'
const WINDOW = '[role=dialog]'
const cardsShown = (f) => f.read(() => [...new Set([...document.querySelectorAll('[data-target^="card:"]')].map((e) => e.dataset.target.slice(5)))])
const steps = (f) => f.read(() => window.__flow.stores.useHistory.getState().past.length)
const view = (f) => f.read(() => window.__flow.stores.useCanvasView.getState())
// A button by its words, the last one drawn (the window's side list holds no selector of its own).
const press = async (f, words) => {
  const ok = await f.read((w) => {
    const b = [...document.querySelectorAll('button, [role=option], [role=tab]')].filter((e) => e.textContent.trim().toLowerCase() === w).at(-1)
    b?.click()
    return !!b
  }, words)
  if (!ok) throw new Error(`no "${words}" to press`)
  await f.tick(0)
}
const openPlus = async (f) => {
  await f.click(PLUS)
  // The menu comes cell by cell (Appear): pressed once it's there, as a person would.
  await f.tick(400)
}
// A plane's px to the screen, from a card drawn on it (its plane spot `at`, 200 wide).
const planeToScreen = async (f, title, at) => {
  const card = `[data-target="card:${f.ids.cards[title]}"]`
  await f.until(`${title} is drawn`, async () => (await f.count(card)) > 0)
  const b = await (await f.page.$$(card)).at(-1).boundingBox()
  const k = b.width / 200
  return ([x, y]) => [b.x + (x - at[0]) * k, b.y + (y - at[1]) * k]
}
// A frame drawn on the plane with the pointer, between two of its points.
const drawFrom = async (f, toScreen, from, to) => {
  const [a, b] = [toScreen(from), toScreen(to)]
  await f.page.mouse.move(...a)
  await f.page.mouse.down()
  await f.page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 4 })
  await f.page.mouse.move(...b, { steps: 4 })
  await f.page.mouse.up()
}
const bandSays = (f, words) => f.read((w) => [...document.querySelectorAll('[data-learn="package-band"]')].some((b) => b.textContent.includes(w)), words)

const seeded = (f) => {
  if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
}

export default [
  {
    name: "3.7 Bundles → Made here's + new type, named: it joins the +, a card of it made and named, ⌘Z takes the card away",
    seed: LUNCH,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await openBundles(f)
      await newType(f, 'Partner', 'ct-partner')
      await f.until('its pane has its name to change', async () => (await f.count('[data-type-pane="ct-partner"] [aria-label="Its name"]')) > 0, 5000)
      await closeBundles(f)

      await openPlus(f)
      await f.until('Partner is in the +', async () => (await f.count(`${MENU} [data-key="ct-partner"]`)) > 0)
      const before = (await cardsShown(f)).length
      await f.click(`${MENU} [data-key="ct-partner"]`)
      const s = await f.until('a partner card was made, its title field typed in', async (s) => s.cardSelected && (await cardsShown(f)).length === before + 1)
      const id = s.cardSelected
      await f.until('its title field has the keyboard', () => f.read(() => document.activeElement?.getAttribute('aria-label') === 'Title'))
      const n = await steps(f)
      await f.page.keyboard.type('Acme Logistics')
      await f.key('Enter')
      await f.until('the card has its title and its badge', () =>
        f.read((sel) => {
          const el = [...document.querySelectorAll(sel)].at(-1)
          return !!el && el.textContent.includes('Acme Logistics') && el.textContent.toLowerCase().includes('partner')
        }, `[data-target="card:${id}"]`),
      )
      // Naming joined its making: one step.
      if ((await steps(f)) !== n) throw new Error(`naming a just-made card should join its making: ${n} → ${await steps(f)}`)
      await f.page.keyboard.down('Meta')
      await f.page.keyboard.press('z')
      await f.page.keyboard.up('Meta')
      await f.until('⌘Z took the card away', async () => !(await cardsShown(f)).includes(id))
    },
  },
  {
    name: "7.4 Made here's + new type → describe it: Bundles gives way, the agent shows the type and a card of it, nothing made until apply; then it is in the +",
    seed: LUNCH,
    // The agent answers from its dev stub: no model, no key.
    open: (ids) => `${lunchFocus(ids)}&agentStub=1`,
    async run(f) {
      seeded(f)
      await openBundles(f)
      await openBundle(f, 'Made here')
      await pressIn(f, '+ new type', true)
      await f.until('it can be described', () => f.read(() => !!document.querySelector('[aria-label="What the new type is for"]')))
      await f.click('[aria-label="What the new type is for"]')
      await f.page.keyboard.type('Suppliers: price per box, boxes a week')
      const n = await steps(f)
      await press(f, 'describe it')
      await f.until('Bundles gave way to the agent', async () => (await f.count('[aria-label="Close Bundles"]')) === 0, 5000)
      await f.until('the type is shown as a card with its fields', () => f.read(() => {
        const t = document.querySelector('[data-type-sample="ct-supplier"]')
        return !!t && /price per box/i.test(t.textContent) && /supplier/i.test(t.textContent)
      }), 10000)
      if ((await steps(f)) !== n) throw new Error('the type was made before it was applied')
      await press(f, 'apply')
      await f.until('it was made in one undo step', async () => (await steps(f)) === n + 1, 5000)
      await openPlus(f)
      await f.until('Supplier is in the +', async () => (await f.count(`${MENU} [data-key="ct-supplier"]`)) > 0)
    },
  },
  {
    name: "3.7 a card's right-click → edit its type…: the window opens on its type",
    seed: LUNCH,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const card = `[data-target="card:${f.ids.cards['Office workers']}"]`
      await f.until('the card is drawn', async () => (await f.count(card)) > 0)
      const el = (await f.page.$$(card)).at(-1)
      await el.click({ button: 'right' })
      await f.tick(400)
      await f.until('its menu offers edit its type…', async () => (await f.count('[role=menu] [data-key="type"]')) > 0)
      await f.click('[role=menu] [data-key="type"]')
      // Bundles as the page, the customer picked (D-538 phase 2 step 4).
      await f.until('Bundles is open on customer', async () => (await f.count('[data-type-pane="customer"]')) > 0, 10000)
      await f.until('it reads the customer', () => f.read(() => document.querySelector('[data-type-pane="customer"]')?.textContent.toLowerCase().includes('a group of people')))
    },
  },
  {
    name: "D-530 the plane's right-click offers what the + does: the types and a package, under their bundles",
    seed: LUNCH,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await openPlus(f)
      const plus = await f.read((m) => [...document.querySelectorAll(`${m} [data-key]`)].map((e) => e.dataset.key), MENU)
      await f.key('Escape')
      await f.tick(400)
      const card = `[data-target="card:${f.ids.cards['Office workers']}"]`
      await f.until('the card is drawn', async () => (await f.count(card)) > 0)
      const b = await (await f.page.$$(card)).at(-1).boundingBox()
      // An empty spot of the plane, well right of the cards (they stand at x 100, the plane is 1200 wide).
      await f.page.mouse.click(b.x + b.width * 3, b.y + b.height / 2, { button: 'right' })
      await f.tick(400)
      await f.until("the plane's menu", async () => (await f.count('[role=menu] [data-key="heading"]')) > 0)
      const here = await f.read(() => [...document.querySelectorAll('[role=menu] [data-key]')].map((e) => e.dataset.key))
      const faces = plus.filter((k) => k === 'package' || k.startsWith('ct-') || ['customer', 'problem', 'competitor', 'idea', 'feature'].includes(k))
      const missing = faces.filter((k) => !here.includes(k))
      if (!faces.includes('package')) throw new Error(`the + has no package: ${plus.join(', ')}`)
      if (missing.length) throw new Error(`the right-click lacks what the + has: ${missing.join(', ')}`)
    },
  },
  {
    name: "3.5 a card's right-click → change type…, idea: the problem is an idea in one undo step, ⌘Z makes it a problem again",
    seed: LUNCH,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const card = `[data-target="card:${f.ids.cards['Lunch is greasy and dear']}"]`
      const typeOf = () =>
        f.read((sel) => {
          const at = [...document.querySelectorAll(sel)].at(-1)
          return (at?.matches('[data-type]') ? at : at?.querySelector('[data-type]'))?.getAttribute('data-type') ?? null
        }, card)
      await f.until('the problem is drawn', async () => (await typeOf()) === 'problem')
      const n = await steps(f)
      const el = (await f.page.$$(card)).at(-1)
      await el.click({ button: 'right' })
      await f.tick(400)
      await f.until('its menu offers change type…', async () => (await f.count('[role=menu] [data-key="retype"]')) > 0)
      await f.click('[role=menu] [data-key="retype"]')
      await f.until('the window asks first', async () => (await f.count(WINDOW)) > 0, 10000)
      await f.tick(400)
      await press(f, 'idea')
      await press(f, 'make it an idea')
      await f.until('the card is an idea', async () => (await typeOf()) === 'idea')
      if ((await steps(f)) !== n + 1) throw new Error(`a card's type changed should be one undo step: ${n} → ${await steps(f)}`)
      await f.page.keyboard.down('Meta')
      await f.page.keyboard.press('z')
      await f.page.keyboard.up('Meta')
      await f.until('⌘Z made it a problem again', async () => (await typeOf()) === 'problem')
    },
  },
  {
    name: 'a holder right-clicked offers its type and another: a crew made a package keeps its two, in one undo step (the user, 2026-12-22)',
    seed: { ...ABLE, cards: [{ ...ABLE.cards[0], memberIds: ['c-office', 'i-preorder'] }, ABLE.cards[1]] },
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const crew = `[data-target="card:${f.ids.cards['Kitchen crew']}"]`
      const band = `${crew} [data-learn="package-band"]`
      const says = () => f.read((sel) => [...document.querySelectorAll(sel)].at(-1)?.textContent.toLowerCase() ?? '', band)
      await f.until('its band is drawn', async () => (await f.count(band)) > 0)
      await f.tick(600)
      await (await f.page.$$(band)).at(-1).click({ button: 'right' })
      await f.tick(400)
      await f.until('its menu offers edit its type… and change type…', async () => (await f.count('[role=menu] [data-key="type"]')) > 0 && (await f.count('[role=menu] [data-key="retype"]')) > 0)
      const n = await steps(f)
      await f.click('[role=menu] [data-key="retype"]')
      await f.until('the window asks first', async () => (await f.count(WINDOW)) > 0, 10000)
      await f.tick(400)
      const offered = await f.read((w) => [...document.querySelectorAll(`${w} button, ${w} [role=tab], ${w} [role=radio]`)].map((e) => e.textContent.trim().toLowerCase()), WINDOW)
      if (!offered.includes('package') || offered.includes('idea')) throw new Error(`a holder should be offered only holders: ${offered.join(', ')}`)
      await press(f, 'package')
      await press(f, 'make it a package')
      await f.until('a package still holding the two', async () => (await says()).includes('package') && (await says()).includes('2 inside'), 5000)
      if ((await steps(f)) !== n + 1) throw new Error(`its type changed should be one undo step: ${n} → ${await steps(f)}`)
    },
  },
  {
    name: 'a made type that holds cards, folded by its band, lays them out again from its card (the user, 2026-12-21)',
    seed: { ...ABLE, cards: [{ ...ABLE.cards[0], memberIds: ['c-office', 'i-preorder'] }, ABLE.cards[1]] },
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const crew = `[data-target="card:${f.ids.cards['Kitchen crew']}"]`
      await f.until('its band is drawn', async () => (await f.count(`${crew} [data-learn="package-band"]`)) > 0)
      await f.tick(600)
      await f.click(`${crew} button[title="fold its members into it"]`)
      await f.until('folded', () => f.read((sel) => !document.querySelector(`${sel} [data-learn="package-band"]`), crew))
      await f.tick(600)
      const out = `${crew} button[title="lay what it holds out on the plane"]`
      await f.until('its card offers + 2 inside', async () => (await f.count(out)) > 0, 3000)
      await f.click(out)
      await f.until('laid out again, its band back', async () => (await f.count(`${crew} [data-learn="package-band"]`)) > 0, 3000)
    },
  },
  {
    name: 'a made type that holds cards, folded while empty: a card picked into it from its panel can be laid out (the user, 2026-12-21)',
    seed: {
      ...ABLE,
      cardTypes: [{ ...CREW, fields: [{ key: 'when', label: 'When', kind: 'text', show: 'face' }, { key: 'state', label: 'State', kind: 'choice', options: ['planned', 'out'], show: 'face' }] }, SUPPLIER],
      cards: [{ ...ABLE.cards[0], folded: true, values: { when: 'March', state: 'planned' } }, ABLE.cards[1]],
    },
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const crew = `[data-target="card:${f.ids.cards['Kitchen crew']}"]`
      // Folded while empty, it's drawn open (D-531): its panel from its band.
      await openPanel(f, 'Kitchen crew', ' [data-learn="package-band"]')
      await f.click(`${PANEL} button::-p-text(+ card)`)
      await f.tick(400)
      await f.page.keyboard.type('Office workers')
      await f.tick(300)
      await f.key('Enter')
      await f.until('Office workers is in what it holds', () => panelSays(f, 'Office workers'), 5000)
      await f.tick(600)
      const band = `${crew} [data-learn="package-band"]`
      const out = `${crew} button[title="lay what it holds out on the plane"]`
      // Its `+ 1 inside` seen on its face, not pushed under it by the face's own rows (the user found it gone).
      const seen = (sel) =>
        f.read((sel) => {
          const b = [...document.querySelectorAll(sel)].at(-1)
          if (!b) return false
          const r = b.getBoundingClientRect()
          const at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
          return !!at && b.contains(at)
        }, sel)
      await f.until('its card shows + 1 inside', () => seen(out), 3000)
      await f.click(out)
      await f.until('laid out, its band drawn', async () => (await f.count(band)) > 0, 3000)
    },
  },
  {
    name: 'D-531 an empty holder drawn is a frame of its own size: it says drop cards here, its fold off, its band drags it alone',
    seed: { ...ABLE, cards: [{ ...ABLE.cards[0], memberIds: [], w: 300, h: 200, x: 650, y: 75 }, ABLE.cards[1]] },
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const crew = `[data-target="card:${f.ids.cards['Kitchen crew']}"]`
      const band = `${crew} [data-learn="package-band"]`
      await f.until('its frame and band are drawn', async () => (await f.count(band)) > 0)
      await f.until('it says drop cards here', () => f.read((sel) => document.querySelector(sel)?.textContent.includes('drop cards here'), crew))
      const off = await f.read((sel) => [...document.querySelectorAll(`${sel} button`)].find((b) => b.title === 'nothing to fold yet')?.disabled ?? null, crew)
      if (off !== true) throw new Error(`its fold should be off while empty: ${off}`)
      // Against Bakery Lenz, which stays: the view glides to what's selected (D-516).
      const lenz = `[data-target="card:${f.ids.cards['Bakery Lenz']}"]`
      const box = async () => {
        const [a, l] = [await (await f.page.$$(crew)).at(-1).boundingBox(), await (await f.page.$$(lenz)).at(-1).boundingBox()]
        return { x: a.x - l.x, y: a.y - l.y, width: a.width, height: a.height }
      }
      const was = await box()
      const n = await steps(f)
      const b = await (await f.page.$$(band)).at(-1).boundingBox()
      await f.page.mouse.move(b.x + 40, b.y + b.height / 2)
      await f.page.mouse.down()
      await f.page.mouse.move(b.x + 120, b.y + b.height / 2 + 60, { steps: 6 })
      await f.page.mouse.up()
      await f.until('moved, one undo step', async () => (await steps(f)) === n + 1, 3000)
      await f.tick(600)
      const now = await box()
      if (!(now.x > was.x + 20 && now.y > was.y + 20)) throw new Error(`its frame didn't move: ${JSON.stringify([was, now])}`)
      if (Math.abs(now.width - was.width) > 2 || Math.abs(now.height - was.height) > 2) throw new Error(`its frame changed size: ${JSON.stringify([was, now])}`)
    },
  },
  {
    name: 'D-531 a card dragged wholly into a frame goes in (the frame lit on the way), one undo step; dragged wholly out it comes out',
    seed: { ...ABLE, cards: [{ ...ABLE.cards[0], memberIds: [], w: 300, h: 200, x: 650, y: 75 }, ABLE.cards[1]] },
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const crew = `[data-target="card:${f.ids.cards['Kitchen crew']}"]`
      const lenz = `[data-target="card:${f.ids.cards['Bakery Lenz']}"]`
      const drag = async (by, check) => {
        const toScreen = await planeToScreen(f, 'Bakery Lenz', [600, 400])
        const from = toScreen([700, 440])
        const to = toScreen([700 + by[0], 440 + by[1]])
        await f.page.mouse.move(...from)
        await f.page.mouse.down()
        await f.page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 })
        await f.page.mouse.move(...to, { steps: 4 })
        await check?.()
        await f.page.mouse.up()
      }
      await f.until('both drawn', async () => (await f.count(crew)) > 0 && (await f.count(lenz)) > 0)
      const n = await steps(f)
      await drag([125, -275], async () => {
        await f.until('the frame is lit while it would go in', async () => (await f.count(`${crew}[data-over]`)) > 0)
      })
      await f.until('it went in', () => bandSays(f, '− 1 inside'), 5000)
      if ((await steps(f)) !== n + 1) throw new Error(`moving it in should be one undo step: ${n} → ${await steps(f)}`)
      if ((await f.count(`${crew}[data-over]`)) > 0) throw new Error('the frame stayed lit after the drop')
      await f.key('Escape')
      await f.tick(1200)
      await drag([-125, 400])
      await f.until('it came out', () => bandSays(f, 'empty'), 5000)
      await undo(f)
      await f.until('⌘Z put it back in', () => bandSays(f, '− 1 inside'), 5000)
    },
  },
  {
    name: 'D-531 a selected holder resizes from its corner: one undo step, never smaller than the cards it holds',
    seed: { ...ABLE, cards: [{ ...ABLE.cards[0], memberIds: ['w-lenz'], w: 300, h: 200, x: 575, y: 375 }, ABLE.cards[1]] },
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const crew = `[data-target="card:${f.ids.cards['Kitchen crew']}"]`
      const lenz = `[data-target="card:${f.ids.cards['Bakery Lenz']}"]`
      await f.until('its frame is drawn', async () => (await f.count(`${crew} [data-learn="package-band"]`)) > 0)
      await (await f.page.$$(`${crew} [data-learn="package-band"]`)).at(-1).click()
      await f.tick(1200)
      const handle = `${crew} [data-h="se"]`
      await f.until('its handles show', async () => (await f.count(handle)) > 0)
      const size = async () => {
        const [a, l] = [await (await f.page.$$(crew)).at(-1).boundingBox(), await (await f.page.$$(lenz)).at(-1).boundingBox()]
        return { w: a.width / l.width, h: a.height / l.width, right: (a.x + a.width - l.x - l.width) / l.width }
      }
      const was = await size()
      const pull = async (by) => {
        const h = await (await f.page.$$(handle)).at(-1).boundingBox()
        const [x, y] = [h.x + h.width / 2, h.y + h.height / 2]
        await f.page.mouse.move(x, y)
        await f.page.mouse.down()
        await f.page.mouse.move(x + by[0] / 2, y + by[1] / 2, { steps: 4 })
        await f.page.mouse.move(x + by[0], y + by[1], { steps: 4 })
        await f.page.mouse.up()
      }
      const n = await steps(f)
      const k = (await (await f.page.$$(lenz)).at(-1).boundingBox()).width / 200
      await pull([100 * k, 75 * k])
      await f.until('resized, one undo step', async () => (await steps(f)) === n + 1, 3000)
      await f.tick(400)
      const big = await size()
      if (!(big.w > was.w + 0.3 && big.h > was.h + 0.2)) throw new Error(`it didn't grow: ${JSON.stringify([was, big])}`)
      // Pulled in past Bakery Lenz: it stops round it.
      await pull([-600 * k, -400 * k])
      await f.until('resized again', async () => (await steps(f)) === n + 2, 3000)
      await f.tick(400)
      const small = await size()
      if (small.right < -0.01) throw new Error(`it shrank past the card it holds: ${JSON.stringify(small)}`)
      await undo(f)
      await undo(f)
      await f.tick(400)
      const back = await size()
      if (Math.abs(back.w - was.w) > 0.05 || Math.abs(back.h - was.h) > 0.05) throw new Error(`⌘Z didn't put its size back: ${JSON.stringify([was, back])}`)
    },
  },
  {
    name: 'D-531 + → package draws its frame: the cards wholly inside go in, one undo step, ⌘Z takes it away',
    seed: LUNCH,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const toScreen = await planeToScreen(f, 'Office workers', [100, 100])
      await openPlus(f)
      await f.click(`${MENU} [data-key="package"]`)
      await f.until('the pointer draws a package', async () => (await f.count('[aria-label="Draw a package"]')) > 0)
      const n = await steps(f)
      // Round Office workers and the problem under it, not the idea further down.
      await drawFrom(f, toScreen, [75, 75], [350, 425])
      await f.until('a package holding the two', () => bandSays(f, '− 2 inside'), 5000)
      if ((await steps(f)) !== n + 1) throw new Error(`drawing a package should be one undo step: ${n} → ${await steps(f)}`)
      await undo(f)
      await f.until('⌘Z took it away', async () => !(await bandSays(f, 'inside')))
    },
  },
  {
    name: 'D-531 + → a made type that holds cards draws an empty frame over nothing; Escape stops drawing',
    seed: ABLE,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const toScreen = await planeToScreen(f, 'Bakery Lenz', [600, 400])
      await openPlus(f)
      await f.click(`${MENU} [data-key="ct-crew"]`)
      await f.until('the pointer draws a crew', async () => (await f.count('[aria-label="Draw a crew"]')) > 0)
      await f.key('Escape')
      await f.until('Escape stopped it', async () => (await f.count('[aria-label="Draw a crew"]')) === 0)
      await f.tick(600)
      await openPlus(f)
      await f.click(`${MENU} [data-key="ct-crew"]`)
      await f.until('drawing again', async () => (await f.count('[aria-label="Draw a crew"]')) > 0)
      await drawFrom(f, toScreen, [850, 525], [1150, 700])
      await f.until('an empty crew, its frame saying drop cards here', () => f.read(() => [...document.querySelectorAll('[data-learn="package-band"]')].some((b) => b.textContent.includes('empty') && b.closest('[data-target]')?.textContent.includes('drop cards here'))), 5000)
    },
  },
  {
    name: 'D-531 two cards selected, right-click → group as a made type: a crew round them',
    seed: ABLE,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const one = `[data-target="card:${f.ids.cards['Office workers']}"]`
      const two = `[data-target="card:${f.ids.cards['Lunch is greasy and dear']}"]`
      await f.until('both drawn', async () => (await f.count(one)) > 0 && (await f.count(two)) > 0)
      await (await f.page.$$(one)).at(-1).click()
      await f.page.keyboard.down('Shift')
      await (await f.page.$$(two)).at(-1).click()
      await f.page.keyboard.up('Shift')
      await f.until('two selected', async () => (await view(f)).cardMulti.length === 2)
      await (await f.page.$$(two)).at(-1).click({ button: 'right' })
      await f.tick(400)
      await f.until('its menu offers group as crew', async () => (await f.count('[role=menu] [data-key="group-ct-crew"]')) > 0)
      await f.click('[role=menu] [data-key="group-ct-crew"]')
      await f.until('a crew holding the two', async () => {
        const bands = await f.read(() => [...document.querySelectorAll('[data-learn="package-band"]')].map((b) => b.textContent))
        return bands.some((t) => t.includes('Crew 2') && t.includes('− 2 inside'))
      }, 5000)
    },
  },
  {
    name: "4.4 a type that holds cards: its card's panel picks two, each one undo step",
    seed: ABLE,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await openPanel(f, 'Kitchen crew', ' [data-learn="package-band"]')
      for (const title of ['Office workers', 'Pre-order from home cooks']) {
        // Picks on one card within 2 s join one step (history.ts' MERGE_WITHIN_MS, as a package's); a person's are apart.
        await f.tick(2100)
        const n = await steps(f)
        await f.click(`${PANEL} button::-p-text(+ card)`)
        await f.tick(400)
        await f.page.keyboard.type(title)
        await f.tick(300)
        await f.key('Enter')
        await f.until(`${title} is in what it holds`, async () => (await steps(f)) === n + 1 && (await panelSays(f, title)), 5000)
      }
      await undo(f)
      await f.until('⌘Z took the second out', async () => !(await panelSays(f, 'Pre-order from home cooks')) && (await panelSays(f, 'Office workers')))
    },
  },
  {
    name: "4.4 a type with a list inside: + product in its card's panel adds a row, ⌘Z takes it away",
    seed: ABLE,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await openPanel(f, 'Bakery Lenz')
      const n = await steps(f)
      await f.until('its + product', async () => (await f.page.$$(`${PANEL} button::-p-text(+ product)`)).length > 0)
      await f.tick(300)
      await f.click(`${PANEL} button::-p-text(+ product)`)
      await f.until("the row's name field has the keyboard", () => f.read(() => document.activeElement?.getAttribute('aria-label') === "A new product's name"))
      await f.page.keyboard.type('Croissant')
      await f.key('Enter')
      await f.until('the row is in the panel, one undo step', async () => (await panelSays(f, 'Croissant')) && (await steps(f)) === n + 1, 5000)
      await f.key('Escape')
      await f.tick(300)
      await undo(f)
      await f.until('⌘Z took the row away', async () => !(await panelSays(f, 'Croissant')))
    },
  },
  {
    name: "4.4 a type's list switched off: it asks, every card's rows go with it, one ⌘Z brings them all back",
    seed: { ...ABLE, items: ['Croissant', 'Rye loaf'].map((name, i) => ({ id: `w-row${i}`, cardId: 'w-lenz', list: 'rows', values: { name }, createdAt: i + 1 })) },
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const both = async () => (await panelSays(f, 'Croissant')) && (await panelSays(f, 'Rye loaf'))
      await openPanel(f, 'Bakery Lenz')
      await f.until('both rows are in the panel', both)
      const n = await steps(f)
      const card = (await f.page.$$(`[data-target="card:${f.ids.cards['Bakery Lenz']}"]`)).at(-1)
      await card.click({ button: 'right' })
      await f.tick(400)
      await f.click('[role=menu] [data-key="type"]')
      const box = '[role=dialog] [aria-label="Supplier has a list inside"]'
      await f.until('Bundles is open on Supplier', async () => (await f.count(box)) > 0, 10000)
      await f.tick(1500)
      await f.click(box)
      await f.tick(400)
      await f.until('it asks, saying how many go', () => f.read(() => [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].some((d) => d.textContent.includes('2 products go with it'))))
      if ((await steps(f)) !== n) throw new Error('nothing should be written before the answer')
      await press(f, 'take the list away')
      await f.until('the list went, one undo step', async () => (await steps(f)) === n + 1, 5000)
      await f.key('Escape')
      await f.until('the window closed', async () => (await f.count(box)) === 0)
      await f.until('no row is left in the panel', async () => !(await panelSays(f, 'Croissant')) && !(await panelSays(f, 'Rye loaf')))
      await undo(f)
      await f.until('⌘Z brought both rows back', both, 5000)
    },
  },
  {
    name: "D-517 Bundles' map, edit links: a type dragged to another links them, needed by every card, ⌘Z takes it back",
    seed: ABLE,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      // Room for the whole map of types under Bundles' head, so both blocks are under the pointer.
      await f.page.setViewport({ width: 1400, height: 1000 })
      await openBundles(f)
      await pressIn(f, 'edit links', true)
      await f.until('the map is drawn', async () => (await f.count('[data-type-map] [data-type="ct-crew"]')) > 0)
      await f.tick(600)
      await f.read((sel) => document.querySelector(sel)?.scrollIntoView({ block: 'center' }), '[data-type-map]')
      await f.tick(300)
      const LINK = '[data-link="ct-crew>idea"]'
      const middle = async (type) => {
        const b = await (await f.page.$(`[data-type-map] [data-type="${type}"]`)).boundingBox()
        return [b.x + b.width / 2, b.y + b.height / 2]
      }
      const was = await steps(f)
      const from = await middle('ct-crew')
      const to = await middle('idea')
      await f.page.mouse.move(...from)
      await f.page.mouse.down()
      await f.page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 })
      await f.page.mouse.move(...to, { steps: 4 })
      await f.page.mouse.up()
      await f.until('the two are linked, the new link the one picked', async () => (await f.count(`${LINK}[aria-pressed="true"]`)) === 1)
      await f.until('it is one undo step', async () => (await steps(f)) === was + 1)
      const NEEDS = '[aria-label="Every crew needs an idea"]'
      await f.click(NEEDS)
      await f.until('every crew needs one', () => f.read((sel) => document.querySelector(sel)?.getAttribute('aria-checked') === 'true' || !!document.querySelector(sel)?.checked, NEEDS))
      await pressIn(f, 'done', true)
      await f.until('the map of bundles again', async () => (await f.count('[data-type-map]')) === 0, 5000)
      await closeBundles(f)
      while ((await steps(f)) > was) {
        const n = await steps(f)
        await undo(f)
        await f.until('⌘Z takes a step back', async () => (await steps(f)) < n)
      }
      await openBundles(f)
      await pressIn(f, 'edit links', true)
      await f.until('the map is drawn again', async () => (await f.count('[data-type-map] [data-type="ct-crew"]')) > 0)
      await f.until('the link is gone', async () => (await f.count(LINK)) === 0)
    },
  },
  {
    name: "D-517 a link every card of a type needs: its card's panel says so, linked there it doesn't, ⌘Z and it does again",
    seed: { ...ABLE, cardTypes: [{ ...CREW, links: [{ to: 'idea', kind: 'relates', must: true }] }, SUPPLIER] },
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await openPanel(f, 'Kitchen crew', ' [data-learn="package-band"]')
      await f.until('its panel says what it needs', () => panelSays(f, 'needs an idea'), 5000)
      const n = await steps(f)
      await f.click(`${PANEL} button::-p-text(+ idea)`)
      await f.tick(400)
      await f.page.keyboard.type('Pre-order from home cooks')
      await f.tick(300)
      await f.key('Enter')
      await f.until('it is linked, one undo step, and needs nothing', async () => (await steps(f)) === n + 1 && (await panelSays(f, 'Pre-order from home cooks')) && !(await panelSays(f, 'needs an idea')), 5000)
      await undo(f)
      await f.until('⌘Z: it needs an idea again', () => panelSays(f, 'needs an idea'), 5000)
    },
  },
  {
    name: 'D-523 a priorities deck: a card of a planned type dropped in a box has its effort and impact, ⌘Z puts it back',
    seed: PLANNED,
    open: (ids) => `/workspaces/${ids.wid}?focus=${ids.pieces['02 First']}`,
    async run(f) {
      seeded(f)
      const id = f.ids.cards['A second oven']
      const box = (col, row) => `[data-ccol="${col}"][data-crow="${row}"]`
      const inBox = (col, row) => f.read((sel) => !!document.querySelector(sel), `${box(col, row)} [data-ccard="${id}"]`)
      await f.until('it stands in effort S, impact high', () => inBox('S', 'high'))
      await f.tick(1000)
      const n = await steps(f)
      const at = async (sel) => {
        const b = await (await f.page.$(sel)).boundingBox()
        return [b.x + b.width / 2, b.y + Math.min(b.height / 2, 40)]
      }
      const from = await at(`[data-ccard="${id}"]`)
      const to = await at(box('L', 'medium'))
      await f.page.mouse.move(...from)
      await f.page.mouse.down()
      await f.page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 })
      await f.page.mouse.move(...to, { steps: 4 })
      await f.tick(100)
      await f.page.mouse.up()
      await f.until('it is in effort L, impact medium, one undo step', async () => (await inBox('L', 'medium')) && (await steps(f)) === n + 1, 5000)
      await undo(f)
      await f.until('⌘Z: back where it was', () => inBox('S', 'high'), 5000)
    },
  },
  {
    name: 'D-523 a card made for one of a type others are for: the link is `for`, and the filter leaves only theirs',
    seed: PLANNED,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await openPanel(f, 'A second oven')
      await f.until('its plan is in its panel', async () => (await panelSays(f, 'impact')) && (await panelSays(f, 'effort')))
      const n = await steps(f)
      await f.click(`${PANEL} button::-p-text(+ segment)`)
      await f.tick(400)
      await f.page.keyboard.type('Night shift')
      await f.tick(300)
      await f.key('Enter')
      await f.until('it is for the night shift, one undo step', async () => (await steps(f)) === n + 1 && (await panelSays(f, 'Night shift')), 5000)
      await f.key('Escape')
      await f.tick(300)
      await f.click('button[title="what this plane shows"]')
      const row = `[data-learn="filter-strip"] [data-key="${f.ids.cards['Night shift']}"]`
      await f.until('the filter offers the night shift', async () => (await f.count(row)) > 0, 5000)
      await f.tick(400)
      await f.click(row)
      const left = [f.ids.cards['A second oven'], f.ids.cards['Night shift']].sort().join()
      await f.until('only the oven and the night shift are left', async () => (await cardsShown(f)).sort().join() === left, 5000)
    },
  },
  {
    name: 'D-525 a type like a competitor: a feature typed in its card’s panel is listed, ⌘Z takes it away',
    seed: ALIKE,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await openPanel(f, 'Calling the kitchen')
      const n = await steps(f)
      await f.click(`${PANEL} button::-p-text(+ feature)`)
      await f.tick(300)
      await f.page.keyboard.type('Ask for anything')
      await f.key('Enter')
      await f.until('it is listed, one undo step', async () => (await steps(f)) === n + 1 && (await panelSays(f, 'Ask for anything')), 5000)
      await f.key('Escape')
      await f.tick(300)
      await undo(f)
      await f.until('⌘Z: gone', async () => (await steps(f)) === n && !(await f.read(() => document.body.textContent.includes('Ask for anything'))), 5000)
    },
  },
  {
    name: '8.2 a deck by a made type’s choice: a card dropped in a column has its value, ⌘Z puts it back',
    seed: LENSES,
    open: (ids) => `/workspaces/${ids.wid}?focus=${ids.pieces['02 Deals']}`,
    async run(f) {
      seeded(f)
      const id = f.ids.cards['City library']
      const inCol = (col) => f.read((c, card) => !!document.querySelector(`[data-ccol="${c}"] [data-ccard="${card}"]`), col, id)
      await f.until('it stands in `first call`', () => inCol('first call'))
      await f.tick(1000)
      const n = await steps(f)
      const at = async (sel) => {
        const b = await (await f.page.$(sel)).boundingBox()
        return [b.x + b.width / 2, b.y + Math.min(b.height / 2, 40)]
      }
      const from = await at(`[data-ccard="${id}"]`)
      const to = await at('[data-ccol="signed"]')
      await f.page.mouse.move(...from)
      await f.page.mouse.down()
      await f.page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 })
      await f.page.mouse.move(to[0], to[1] + 20, { steps: 4 })
      await f.tick(100)
      await f.page.mouse.up()
      await f.until('it is in `signed`, one undo step', async () => (await inCol('signed')) && (await steps(f)) === n + 1, 5000)
      await undo(f)
      await f.until('⌘Z: back in `first call`', () => inCol('first call'), 5000)
    },
  },
  {
    name: '8.3 a matrix of a made type, its list unfolded: a row scored, the card’s cell reads from it, ⌘Z clears it',
    seed: LENSES,
    open: (ids) => `/workspaces/${ids.wid}?focus=${ids.pieces['03 Fit']}`,
    async run(f) {
      seeded(f)
      const ROW = '[aria-label^="One invoice × today"]'
      const says = (sel) => f.read((s) => document.querySelector(s)?.getAttribute('aria-label') ?? '', sel)
      await f.until('the need has a row of its own', async () => (await f.count(ROW)) > 0)
      await f.tick(1000)
      const before = await says(ROW)
      const card = await says('[aria-label^="City library × today"]')
      const n = await steps(f)
      await f.click(ROW)
      await f.tick(100)
      await f.click(ROW)
      await f.until('the row is scored and the card’s cell reads from it', async () => (await says(ROW)) !== before && (await says('[aria-label^="City library × today"]')) !== card && (await steps(f)) === n + 1, 5000)
      await undo(f)
      await f.until('⌘Z clears both', async () => (await says(ROW)) === before && (await says('[aria-label^="City library × today"]')) === card, 5000)
    },
  },
  {
    name: '8.4 a plane’s filter by a made type’s choice: its cards narrow, the others stay, reset brings them back',
    seed: LENSES,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const all = (await f.until('the cards are drawn', async () => (await cardsShown(f)).length === 5)) && (await cardsShown(f))
      await f.click('button[title="what this plane shows"]')
      await f.tick(400)
      await f.click('[data-learn="filter-strip"] [data-key="signed"]')
      await f.until('only the signed deal and the other types are shown', async () => {
        const now = await cardsShown(f)
        return now.length === 4 && now.includes(f.ids.cards['Studio Nord']) && !now.includes(f.ids.cards['City library'])
      })
      await press(f, 'reset')
      await f.until('everything is back', async () => (await cardsShown(f)).length === all.length)
    },
  },
  {
    name: "9 a bundle added from Bundles (D-538): Sell's three here in one undo step; taken out, they go (no cards); ⌘Z brings them",
    seed: ABLE,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const here = async () => {
        const said = (await bundlesSays(f)).replace(/\s+/g, ' ')
        return said.slice(said.search(/in this workspace/i), said.search(/you could add/i) < 0 ? undefined : said.search(/you could add/i))
      }
      await openBundles(f)
      await openBundle(f, 'Sell')
      const n = await steps(f)
      await pressIn(f, 'add to this workspace', true)
      await f.until('Sell is here, one undo step', async () => /Sell/.test(await here()) && (await steps(f)) === n + 1, 8000)
      await closeBundles(f)
      await openPlus(f)
      await f.until('its three are in the +', async () => (await f.count(`${MENU} [data-key="ct-account"]`)) > 0 && (await f.count(`${MENU} [data-key="ct-deal"]`)) > 0 && (await f.count(`${MENU} [data-key="ct-objection"]`)) > 0, 5000)
      await f.key('Escape')
      await f.tick(400)
      await openBundles(f)
      await openBundle(f, 'Sell')
      await pressIn(f, 'take it out', true)
      await f.until('Sell is out, one undo step', async () => !/Sell/.test(await here()) && (await steps(f)) === n + 2, 8000)
      await closeBundles(f)
      await openPlus(f)
      await f.until('its types left the +', async () => (await f.count(`${MENU} [data-key="ct-deal"]`)) === 0, 5000)
      await f.key('Escape')
      await f.tick(400)
      await undo(f)
      await openPlus(f)
      await f.until('⌘Z brought them back', async () => (await f.count(`${MENU} [data-key="ct-deal"]`)) > 0, 5000)
    },
  },
  {
    name: "D-538 back to Sell's: a Sell type renamed here says so; put back it is Sell's again in one undo step, ⌘Z the rename again",
    seed: ABLE,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await openBundles(f)
      await openBundle(f, 'Sell')
      await pressIn(f, 'add to this workspace', true)
      await f.until('Sell is here', () => f.read(() => /take it out/i.test(document.body.textContent)), 8000)
      await openTypeIn(f, 'Sell', 'Deal', 'ct-deal')
      await editType(f, 'ct-deal')
      const NAME = '[data-type-pane="ct-deal"] [aria-label="Its name"]'
      const n = await steps(f)
      await (await f.page.$(NAME)).click({ clickCount: 3 })
      await f.page.keyboard.type('Order')
      await f.key('Enter')
      await f.until('renamed, one undo step, changed here', async () => (await steps(f)) === n + 1 && /Changed in this workspace/.test(await bundlesSays(f)), 5000)
      await pressIn(f, 'done', true)
      await pressIn(f, "back to sell's", true)
      const name = () => f.read((sel) => document.querySelector(sel)?.querySelector('h2')?.textContent ?? '', '[data-type-pane="ct-deal"]')
      await f.until("put back: Deal, as Sell's, one undo step", async () => (await name()) === 'Deal' && (await steps(f)) === n + 2 && !/Changed in this workspace/.test(await bundlesSays(f)), 5000)
      // ⌘Z inside Bundles (its `data-undo`): the rename again.
      await (await f.page.$('[data-type-pane="ct-deal"] h2')).click()
      await undo(f)
      await f.until('⌘Z: Order again, changed here', async () => (await name()) === 'Order' && /Changed in this workspace/.test(await bundlesSays(f)), 5000)
    },
  },
]
