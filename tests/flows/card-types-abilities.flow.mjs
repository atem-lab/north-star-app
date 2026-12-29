// Card types, items 19–22 and 24 of the user's test list (2026-12-23): what a made type's abilities do, checked in the
// real app on the situations' stage, not how it looks. Holding switched off lets go of the members; a list's rows
// edited and deleted in the panel and shown on the face while pointed at; a plan switched off takes the values; a
// tested type's status, evidence, `!` and `+ test it`, and testing switched off; the map of types linked and unlinked
// by the keyboard. Each change one undo step. (Drawing frames, dragging in and out, and the map's drag are in
// card-types.flow.mjs.)
import { LUNCH, lunchFocus } from './seeds/lunch.mjs'

const CREW = { id: 'ct-crew', name: 'Crew', tone: 'lime', holds: true, fields: [], createdAt: 1 }
const SUPPLIER = { id: 'ct-supplier', name: 'Supplier', tone: 'sand', fields: [], list: { one: 'Product', many: 'Products', fields: [{ key: 'price', label: 'Price', kind: 'number' }] }, createdAt: 2 }
const PROJECT = { id: 'ct-project', name: 'Project', tone: 'gold', plan: true, createdAt: 3 }
const PITCH = { id: 'ct-pitch', name: 'Pitch', tone: 'fuchsia', tested: true, createdAt: 4 }
const DECK = { id: 'k-tests', kind: 'kanban', x: 0, y: 900, w: 900, h: 500, name: '02 Tests', kanban: { cols: [{ id: 'todo', name: 'todo' }, { id: 'done', name: 'done', done: true }] } }

const HOLDING = {
  ...LUNCH,
  cardTypes: [CREW],
  cards: [{ id: 'w-crew', type: 'ct-crew', pieceId: 'p-lunch', title: 'Kitchen crew', x: 600, y: 100, values: {}, memberIds: ['c-office'] }],
}
const LISTED = {
  ...LUNCH,
  cardTypes: [SUPPLIER],
  cards: [{ id: 'w-lenz', type: 'ct-supplier', pieceId: 'p-lunch', title: 'Bakery Lenz', x: 600, y: 200, values: {} }],
  items: [
    { id: 'w-row0', cardId: 'w-lenz', list: 'rows', values: { name: 'Croissant', price: 2 }, createdAt: 1 },
    { id: 'w-row1', cardId: 'w-lenz', list: 'rows', values: { name: 'Rye loaf', price: 4 }, createdAt: 2 },
  ],
}
const PLANNED = {
  ...LUNCH,
  cardTypes: [PROJECT],
  cards: [{ id: 'j-oven', type: 'ct-project', pieceId: 'p-lunch', title: 'A second oven', x: 600, y: 100, values: { impact: 'high', effort: 'S' } }],
}
const TESTED = {
  ...LUNCH,
  cardTypes: [PITCH],
  cards: [{ id: 'q-soup', type: 'ct-pitch', pieceId: 'p-lunch', title: 'Soup on Fridays', x: 600, y: 100, values: {} }],
  pieces: [...LUNCH.pieces, DECK],
}
const MAPPED = { ...LUNCH, cardTypes: [CREW], cards: [] }

const WINDOW = '[role=dialog]'
const PANEL = 'aside[role=dialog]'
const PLUS = '[aria-label="Add to the plane"]'
const MENU = '[data-learn="plus-menu"]'
const steps = (f) => f.read(() => window.__flow.stores.useHistory.getState().past.length)
const view = (f) => f.read(() => window.__flow.stores.useCanvasView.getState())
const seeded = (f) => {
  if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
}
const cardSel = (f, title) => `[data-target="card:${f.ids.cards[title]}"]`
const cardSays = (f, title) => f.read((sel) => [...document.querySelectorAll(sel)].at(-1)?.textContent ?? '', cardSel(f, title))
const panelSays = (f, words) => f.read((sel, w) => [...document.querySelectorAll(sel)].at(-1)?.textContent.includes(w) ?? false, PANEL, words)
const bodySays = (f, words) => f.read((w) => document.body.textContent.includes(w), words)
const bandSays = (f, words) => f.read((w) => [...document.querySelectorAll('[data-learn="package-band"]')].some((b) => b.textContent.includes(w)), words)
// A button (or a choice's option) by its words, the last one drawn, inside `within` when given.
const press = async (f, words, within = '') => {
  const ok = await f.read(
    (w, at) => {
      const b = [...document.querySelectorAll(['button', '[role=option]', '[role=tab]', '[role=radio]'].map((s) => `${at} ${s}`.trim()).join(', '))].filter((e) => e.textContent.trim().toLowerCase() === w).at(-1)
      b?.click()
      return !!b
    },
    words,
    within,
  )
  if (!ok) throw new Error(`no "${words}" to press`)
  await f.tick(0)
}
const undo = async (f) => {
  await f.page.keyboard.down('Meta')
  await f.page.keyboard.press('z')
  await f.page.keyboard.up('Meta')
}
const oneStep = async (f, n, what) => {
  await f.until(`${what}: one undo step`, async () => (await steps(f)) === n + 1, 5000)
}
// Its type's window, from a right-click on the card (or a part of it: a holder's band).
const openTypeOf = async (f, title, type, part = '') => {
  const sel = `${cardSel(f, title)}${part}`
  await f.until(`${title} is drawn`, async () => (await f.count(sel)) > 0)
  await (await f.page.$$(sel)).at(-1).click({ button: 'right' })
  await f.tick(400)
  await f.until('the menu offers its type', async () => (await f.count('[role=menu] [data-key="type"]')) > 0)
  await f.click('[role=menu] [data-key="type"]')
await f.until(`Bundles is open on ${type}`, async () => (await f.count(`[data-type-pane="${type}"]`)) > 0, 10000)
  // Bundles as the page with it picked (D-538 phase 2 step 4); the page arrives before what's on it is used.
  await f.tick(1500)
}
const closeWindow = async (f) => {
  await (await f.page.$$('[aria-label="Close Bundles"]')).at(-1).click()
  await f.until('Bundles closed', async () => (await f.count('[data-type-pane]')) === 0, 5000)
  await f.tick(400)
}
// A switch in the type's window, by its words.
const flip = async (f, label) => {
  const sel = `${WINDOW} [aria-label="${label}"]`
  await f.until(`${label} is there`, async () => (await f.count(sel)) > 0)
  await f.click(sel)
  await f.tick(300)
}
const isOn = (f, label) => f.read((sel) => { const e = document.querySelector(sel); return e?.getAttribute('aria-checked') === 'true' || !!e?.checked }, `${WINDOW} [aria-label="${label}"]`)
// A card's panel by a press on it (a holder's on its band).
const openPanel = async (f, title, part = '') => {
  const sel = `${cardSel(f, title)}${part}`
  await f.until(`${title} is drawn`, async () => (await f.count(sel)) > 0)
  await (await f.page.$$(sel)).at(-1).click()
  await f.until(`${title}'s panel`, () => panelSays(f, title), 5000)
  await f.tick(400)
}
// A field typed over and kept with Enter (CommitField).
const typeInto = async (f, sel, text) => {
  await f.until(`${sel} is there`, async () => (await f.count(sel)) > 0)
  await (await f.page.$$(sel)).at(-1).click({ clickCount: 3 })
  await f.page.keyboard.type(text)
  await f.key('Enter')
  await f.tick(300)
}
// What a choice in the panel has picked.
// The cells on a card's face counting its evidence (ProofCells), by what they say.
const proofSays = (f, title) => f.read((sel) => [...document.querySelectorAll(sel)].at(-1)?.querySelector('[aria-label$=" against"]')?.getAttribute('aria-label') ?? '', cardSel(f, title))
const picked = (f, label) => f.read((sel) => [...document.querySelectorAll(sel)].map((e) => e.textContent.trim()).join(), `${PANEL} [role=radiogroup][aria-label="${label}" i] [aria-checked="true"]`)

export default [
  {
    name: 'item 19 holding switched off on a type whose card holds one: it asks, the member is let go, one undo step brings it back',
    seed: HOLDING,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await f.until('the crew holds one', () => bandSays(f, '1 inside'), 5000)
      await f.tick(600)
      await openTypeOf(f, 'Kitchen crew', 'ct-crew', ' [data-learn="package-band"]')
      const n = await steps(f)
      await flip(f, 'Crew holds cards')
      await f.until('it asks first', () => bodySays(f, 'Stop Crews holding cards?'), 3000)
      if ((await steps(f)) !== n) throw new Error('nothing should be written before the answer')
      await press(f, 'stop holding')
      await oneStep(f, n, 'holding switched off')
      // Switched on again, its card holds nothing: the member was let go, not only hidden.
      await flip(f, 'Crew holds cards')
      await f.until('on again, a step of its own', async () => (await isOn(f, 'Crew holds cards')) && (await steps(f)) === n + 2, 5000)
      await closeWindow(f)
      await f.until('the crew holds nothing now', async () => !(await bandSays(f, '1 inside')) && (await bandSays(f, 'empty')), 5000)
      if (!(await f.count(cardSel(f, 'Office workers')))) throw new Error('the card it held should stay on the plane')
      await undo(f)
      await f.until('⌘Z: holding off again', async () => (await steps(f)) === n + 1, 5000)
      await undo(f)
      await f.until('⌘Z: it holds Office workers again', () => bandSays(f, '1 inside'), 5000)
    },
  },
  {
    name: "item 20 a list's row opened in the panel: its name and a field typed in place, deleted, each one undo step; the face lists the rows while pointed at",
    seed: LISTED,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      // The face: a strip while closed, the rows while pointed at.
      await f.until('Bakery Lenz is drawn', async () => (await f.count(cardSel(f, 'Bakery Lenz'))) > 0)
      await f.tick(600)
      await f.until('its strip says two products', async () => /2 products/.test(await cardSays(f, 'Bakery Lenz')), 5000)
      if ((await cardSays(f, 'Bakery Lenz')).includes('Croissant')) throw new Error('closed, the face should not list the rows')
      const b = await (await f.page.$$(cardSel(f, 'Bakery Lenz'))).at(-1).boundingBox()
      await f.page.mouse.move(b.x + b.width / 2, b.y + 12, { steps: 3 })
      await f.until('pointed at, the face lists them', async () => (await cardSays(f, 'Bakery Lenz')).includes('Croissant') && (await cardSays(f, 'Bakery Lenz')).includes('Rye loaf'), 5000)
      await f.page.mouse.move(5, 5)
      await f.tick(400)

      await openPanel(f, 'Bakery Lenz')
      await f.until('both rows in the panel', async () => (await panelSays(f, 'Croissant')) && (await panelSays(f, 'Rye loaf')))
      await f.click(`${PANEL} [title="Open Croissant"], ${PANEL} [aria-label="Open Croissant"]`)
      await f.until('the row is open', async () => (await f.count(`${PANEL} [aria-label="Product's name"]`)) > 0, 3000)
      let n = await steps(f)
      await typeInto(f, `${PANEL} [aria-label="Product's name"]`, 'Butter croissant')
      await oneStep(f, n, 'its name')
      n = await steps(f)
      await typeInto(f, `${PANEL} [aria-label="Price"]`, '3')
      await oneStep(f, n, 'its price')
      await f.until('the panel holds what was typed', () => f.read((sel) => {
        const p = [...document.querySelectorAll(sel)].at(-1)
        return !!p && [...p.querySelectorAll('input, textarea')].some((i) => i.value === 'Butter croissant') && [...p.querySelectorAll('input, textarea')].some((i) => i.value === '3')
      }, PANEL), 3000)
      // The open row's own delete (the panel's last one is the card's).
      n = await steps(f)
      const rowDelete = await f.read((sel) => {
        const name = [...document.querySelectorAll(sel)].at(-1)
        const b = [...document.querySelectorAll('aside[role=dialog] button')].find((x) => x.textContent.trim() === 'delete' && name.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING)
        b?.click()
        return !!b
      }, `${PANEL} [aria-label="Product's name"]`)
      if (!rowDelete) throw new Error('the open row has no delete')
      await oneStep(f, n, 'deleted')
      await f.until('the row is gone', async () => !(await panelSays(f, 'Butter croissant')) && (await panelSays(f, 'Rye loaf')), 3000)
      await undo(f)
      await f.until('⌘Z: the row is back, as typed', async () => (await panelSays(f, 'Butter croissant')) && (await panelSays(f, '3')), 5000)
    },
  },
  {
    name: 'item 21 a plan switched off on a type whose card is rated: it asks, the values go, one undo step brings them back',
    seed: PLANNED,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await openPanel(f, 'A second oven')
      await f.until('its plan in the panel', async () => (await picked(f, 'Impact')) === 'high' && (await picked(f, 'Effort')) === 'S', 5000)
      await f.key('Escape')
      await f.tick(400)
      await openTypeOf(f, 'A second oven', 'ct-project')
      const n = await steps(f)
      await flip(f, 'Project has a plan')
      await f.until('it asks first', () => bodySays(f, 'Take the plan off Projects?'), 3000)
      if ((await steps(f)) !== n) throw new Error('nothing should be written before the answer')
      await press(f, 'take the plan off')
      await oneStep(f, n, 'the plan taken off')
      // On again: the card is rated nothing, its values went.
      await flip(f, 'Project has a plan')
      await f.until('on again, a step of its own', async () => (await isOn(f, 'Project has a plan')) && (await steps(f)) === n + 2, 5000)
      await closeWindow(f)
      await openPanel(f, 'A second oven')
      // Rated nothing, the plan's fields wait under Add.
      await f.until('its plan is empty', async () => (await f.count(`${PANEL} [role=radiogroup][aria-label="impact" i]`)) === 0 && (await panelSays(f, '+ impact')) && (await panelSays(f, '+ effort')), 5000)
      await undo(f)
      await f.until('⌘Z: the plan off again', async () => (await steps(f)) === n + 1, 5000)
      await undo(f)
      await f.until('⌘Z: rated high and S again', async () => (await picked(f, 'Impact')) === 'high' && (await picked(f, 'Effort')) === 'S', 5000)
    },
  },
  {
    name: 'item 22 a tested type: status, evidence for and against counted on the face, `!` when they disagree, + test it makes a task; testing switched off asks',
    seed: TESTED,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await openPanel(f, 'Soup on Fridays')
      for (const status of ['hypothesis', 'testing']) {
        // Changes to one card within 2 s join one step (history.ts' MERGE_WITHIN_MS); a person's are apart.
        await f.tick(2100)
        const n = await steps(f)
        await press(f, status, PANEL)
        await oneStep(f, n, status)
        await f.until(`the face says ${status}`, async () => (await cardSays(f, 'Soup on Fridays')).includes(status), 3000)
      }
      // Evidence for, then against.
      for (const [text, stance] of [['Ten said yes', 'supports'], ['Two said no', 'contradicts']]) {
        const n = await steps(f)
        await f.click(`${PANEL} button::-p-text(+ evidence)`)
        await f.until('its field has the keyboard', () => f.read(() => document.activeElement?.getAttribute('aria-label') === 'What was learned'), 3000)
        await f.page.keyboard.type(text)
        await press(f, stance, PANEL)
        await press(f, 'add', PANEL)
        await oneStep(f, n, `evidence ${stance}`)
        await f.until(`${text} is in the panel`, () => panelSays(f, text), 3000)
      }
      await f.until('the panel counts them', () => panelSays(f, '1 for · 1 against'), 3000)
      await f.until('the face counts them', async () => (await cardSays(f, 'Soup on Fridays')).includes('testing') && (await proofSays(f, 'Soup on Fridays')) === '1 for, 1 against', 3000)
      await f.tick(2100)
      let n = await steps(f)
      await press(f, 'validated', PANEL)
      await oneStep(f, n, 'validated')
      if ((await cardSays(f, 'Soup on Fridays')).includes('!')) throw new Error(`as many for as against: no ! yet: ${await cardSays(f, 'Soup on Fridays')}`)
      // The one for turned against: validated, but nothing supports it.
      n = await steps(f)
      await f.click(`${PANEL} [title="Supports it (click: against)"]`)
      await oneStep(f, n, 'turned against')
      await f.until('the face says ! and the panel why', async () => /validated\s*!/.test(await cardSays(f, 'Soup on Fridays')) && (await panelSays(f, '! Validated, but no evidence supports it yet.')), 3000)
      // Back to testing, so a test can be made.
      await press(f, 'testing', PANEL)
      await f.tick(400)
      n = await steps(f)
      await f.click(`${PANEL} button::-p-text(+ test it)`)
      await oneStep(f, n, 'a test task')
      await f.until('the task is listed for it', () => panelSays(f, 'Test: Soup on Fridays'), 3000)
      await f.key('Escape')
      await f.tick(400)
      // Testing switched off asks first.
      await openTypeOf(f, 'Soup on Fridays', 'ct-pitch')
      n = await steps(f)
      await flip(f, 'Pitch can be tested')
      await f.until('it asks first', () => bodySays(f, 'Stop testing Pitches?'), 3000)
      if ((await steps(f)) !== n) throw new Error('nothing should be written before the answer')
      await press(f, 'take them off')
      await oneStep(f, n, 'testing switched off')
      // On again: no status, no evidence; they went, not only hid.
      await flip(f, 'Pitch can be tested')
      await f.until('on again, a step of its own', async () => (await isOn(f, 'Pitch can be tested')) && (await steps(f)) === n + 2, 5000)
      await closeWindow(f)
      await f.until('the face says no status and counts nothing', async () => !(await cardSays(f, 'Soup on Fridays')).includes('testing') && (await proofSays(f, 'Soup on Fridays')) === '', 5000)
      await undo(f)
      await f.until('⌘Z: testing off again', async () => (await steps(f)) === n + 1, 5000)
      await undo(f)
      await f.until('⌘Z: tested again, its evidence back', async () => (await cardSays(f, 'Soup on Fridays')).includes('testing') && (await proofSays(f, 'Soup on Fridays')) === '0 for, 2 against', 5000)
    },
  },
  {
    name: 'item 24 the map of types by the keyboard: a type picked, linked from `link it to…`, the link deleted, each one undo step',
    seed: MAPPED,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await f.click(PLUS)
      await f.tick(400)
      await f.click(`${MENU} [data-key="types"]`)
      await f.until('the card types window is open', async () => (await view(f)).typesOpen && (await f.count(WINDOW)) > 0, 10000)
      await f.tick(400)
      await press(f, 'how they link')
      const CREW_BLOCK = '[data-type-map] [data-type="ct-crew"]'
      await f.until('the map is drawn', async () => (await f.count(CREW_BLOCK)) > 0)
      await f.tick(400)
      // The keyboard on the crew's block, Enter picks it.
      await f.read((sel) => document.querySelector(sel).focus(), CREW_BLOCK)
      await f.key('Enter')
      const TO = '[aria-label="Link Crew to"]'
      await f.until('it offers link it to…', async () => (await f.count(TO)) > 0, 3000)
      await f.read((sel) => document.querySelector(sel).focus(), TO)
      await f.key('ArrowDown')
      await f.until('the list is open', async () => (await f.count('[role=listbox] [data-picked]')) > 0, 3000)
      for (let i = 0; i < 12 && (await f.read(() => document.querySelector('[role=listbox] [data-picked]')?.dataset.key)) !== 'idea'; i++) {
        await f.key('ArrowDown')
        await f.tick(50)
      }
      const n = await steps(f)
      await f.key('Enter')
      const LINK = '[data-link="ct-crew>idea"]'
      await f.until('crew and idea linked, the link picked', async () => (await f.count(`${LINK}[aria-pressed="true"]`)) === 1, 3000)
      await oneStep(f, n, 'linked')
      // Its form's delete, by the keyboard.
      const del = await f.read(() => {
        const b = [...document.querySelectorAll('[role=dialog] button')].filter((x) => x.textContent.trim() === 'delete').at(-1)
        b?.focus()
        return !!b && document.activeElement === b
      })
      if (!del) throw new Error('the link has no delete')
      await f.key('Enter')
      await oneStep(f, n + 1, 'unlinked')
      await f.until('the link is gone', async () => (await f.count(LINK)) === 0, 3000)
      await undo(f)
      await f.until('⌘Z: linked again', async () => (await f.count(LINK)) === 1, 5000)
    },
  },
]
