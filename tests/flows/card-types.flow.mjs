// Card types made by people (D-499 step 3.1; docs/specs/card-types.md §9, step 3.7) in the real app, on the situations'
// stage (Firebase in memory): the `+`'s `card types…` opens the window, a type is named there and joins the `+`, a card
// of it is made and named as the six's are and ⌘Z takes it away; a card's right-click `edit its type…` opens the window
// on its type; a card's type changed on a workspace kept in `cards` (as every live one is, D-499's move), one undo step
// that ⌘Z takes back.
import { LUNCH, lunchFocus } from './seeds/lunch.mjs'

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
const seeded = (f) => {
  if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
}

export default [
  {
    name: '3.7 + → card types…, a new type named: it joins the +, a card of it made and named, ⌘Z takes the card away',
    seed: LUNCH,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await openPlus(f)
      await f.click(`${MENU} [data-key="types"]`)
      await f.until('the card types window is open', async () => (await view(f)).typesOpen && (await f.count(WINDOW)) > 0, 10000)
      await f.tick(400)
      await press(f, '+ new type')
      await f.until('its name field has the keyboard', () => f.read(() => document.activeElement?.getAttribute('aria-label') === "The new type's name"))
      await f.page.keyboard.type('Partner')
      await f.key('Enter')
      await f.until('the type is made and shown', async () => (await view(f)).typesOpen === 'ct-partner' && (await f.count('[aria-label="Its name"]')) > 0, 5000)
      await f.key('Escape')
      await f.until('the window closed', async () => !(await view(f)).typesOpen && (await f.count(WINDOW)) === 0)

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
    name: '7.4 + new type → describe it: the agent shows the type and a card of it, nothing made until apply; then it is in the +',
    seed: LUNCH,
    // The agent answers from its dev stub: no model, no key.
    open: (ids) => `${lunchFocus(ids)}&agentStub=1`,
    async run(f) {
      seeded(f)
      await openPlus(f)
      await f.click(`${MENU} [data-key="types"]`)
      await f.until('the card types window is open', async () => (await view(f)).typesOpen && (await f.count(WINDOW)) > 0, 10000)
      await f.tick(400)
      await press(f, '+ new type')
      await f.until('it can be described', () => f.read(() => !!document.querySelector('[aria-label="What the new type is for"]')))
      await f.click('[aria-label="What the new type is for"]')
      await f.page.keyboard.type('Suppliers: price per box, boxes a week')
      const n = await steps(f)
      await press(f, 'describe it')
      await f.until('the window gave way to the agent', async () => !(await view(f)).typesOpen)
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
      await f.until('the window is open on customers', async () => (await view(f)).typesOpen === 'customer' && (await f.count(WINDOW)) > 0, 10000)
      await f.until('it reads the customer', () => f.read(() => [...document.querySelectorAll('[role=dialog]')].at(-1)?.textContent.toLowerCase().includes('a group of people')))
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
      await f.until('the window is open on Supplier', async () => (await f.count(box)) > 0, 10000)
      await f.tick(400)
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
    name: 'D-517 the map of types: a type dragged to another links them, needed by every card, ⌘Z takes it back',
    seed: ABLE,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await openPlus(f)
      await f.click(`${MENU} [data-key="types"]`)
      await f.until('the card types window is open', async () => (await view(f)).typesOpen && (await f.count(WINDOW)) > 0, 10000)
      await f.tick(400)
      await press(f, 'how they link')
      await f.until('the map is drawn', async () => (await f.count('[data-type-map] [data-type="ct-crew"]')) > 0)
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
      await f.key('Escape')
      await f.until('the window is shut', async () => !(await view(f)).typesOpen)
      while ((await steps(f)) > was) {
        const n = await steps(f)
        await undo(f)
        await f.until('⌘Z takes a step back', async () => (await steps(f)) < n)
      }
      await openPlus(f)
      await f.click(`${MENU} [data-key="types"]`)
      await f.until('the window is open again', async () => (await f.count(WINDOW)) > 0)
      await f.tick(400)
      await press(f, 'how they link')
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
]
