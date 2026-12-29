// Card types, items 4 to 18 of the user's test list (2026-12-23): what each does, checked in the real app on the
// situations' stage, not how it looks (the two windows' look waits for its own pass). Settings' list, a type made and
// changed in its window with each change one undo step, the six read only, a field taken away or turned, a type
// deleted, a made type's cards made, shown, copied and given another type, and one held refusing it.
import { LUNCH, lunchFocus } from './seeds/lunch.mjs'

const CREW = { id: 'ct-crew', name: 'Crew', tone: 'lime', holds: true, fields: [], createdAt: 1 }
const DEAL = {
  id: 'ct-deal',
  name: 'Deal',
  tone: 'gold',
  fields: [
    { key: 'stage', label: 'Stage', kind: 'choice', options: ['first call', 'signed'], show: 'face' },
    { key: 'price', label: 'Price', kind: 'number', show: 'face' },
    { key: 'note', label: 'Note', kind: 'long', show: 'panel' },
  ],
  createdAt: 2,
}
const LEAD = { id: 'ct-lead', name: 'Lead', tone: 'sand', fields: [{ key: 'stage', label: 'Stage', kind: 'choice', options: ['first call', 'signed'], show: 'face' }], createdAt: 3 }
const DEALS = {
  ...LUNCH,
  cardTypes: [CREW, DEAL, LEAD],
  cards: [
    { id: 'd-acme', type: 'ct-deal', pieceId: 'p-lunch', title: 'Acme deal', x: 450, y: 100, values: { stage: 'signed', price: 1200 } },
    { id: 'd-bare', type: 'ct-deal', pieceId: 'p-lunch', title: 'Bare deal', x: 450, y: 300, values: {} },
    { id: 'w-crew', type: 'ct-crew', pieceId: 'p-lunch', title: 'Kitchen crew', x: 800, y: 100, values: {}, memberIds: ['d-held'] },
    { id: 'd-held', type: 'ct-deal', pieceId: 'p-lunch', title: 'Held deal', x: 850, y: 200, values: {} },
  ],
}

const WINDOW = '[role=dialog]'
const PLUS = '[aria-label="Add to the plane"]'
const MENU = '[data-learn="plus-menu"]'
const PANEL = 'aside[role=dialog]'
const steps = (f) => f.read(() => window.__flow.stores.useHistory.getState().past.length)
const view = (f) => f.read(() => window.__flow.stores.useCanvasView.getState())
const seeded = (f) => {
  if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
}
const cardSel = (f, title) => `[data-target="card:${f.ids.cards[title]}"]`
const cardSays = (f, title) => f.read((sel) => [...document.querySelectorAll(sel)].at(-1)?.textContent ?? '', cardSel(f, title))
const windowSays = (f) => f.read((sel) => [...document.querySelectorAll(sel)].map((d) => d.textContent).join(' '), WINDOW)
const cardsShown = (f) => f.read(() => [...new Set([...document.querySelectorAll('[data-target^="card:"]')].map((e) => e.dataset.target.slice(5)))])
// A button (or a choice's option) by its words, the last one drawn.
const press = async (f, words) => {
  const ok = await f.read((w) => {
    const b = [...document.querySelectorAll('button, [role=option], [role=tab], [role=radio], [role=menuitem]')].filter((e) => e.textContent.trim().toLowerCase() === w).at(-1)
    b?.click()
    return !!b
  }, words)
  if (!ok) throw new Error(`no "${words}" to press`)
  await f.tick(0)
}
const undo = async (f) => {
  await f.page.keyboard.down('Meta')
  await f.page.keyboard.press('z')
  await f.page.keyboard.up('Meta')
}
const chord = async (f, key) => {
  await f.page.keyboard.down('Meta')
  await f.page.keyboard.press(key)
  await f.page.keyboard.up('Meta')
}
const openPlus = async (f) => {
  await f.click(PLUS)
  await f.tick(400)
}
const rightClick = async (f, title) => {
  await f.until(`${title} is drawn`, async () => (await f.count(cardSel(f, title))) > 0)
  await (await f.page.$$(cardSel(f, title))).at(-1).click({ button: 'right' })
  await f.tick(400)
}
const menuPick = async (f, key) => {
  await f.until(`the menu offers ${key}`, async () => (await f.count(`[role=menu] [data-key="${key}"]`)) > 0)
  await f.click(`[role=menu] [data-key="${key}"]`)
}
// Its type's window, from a card's right-click.
const openTypeOf = async (f, title, type) => {
  await rightClick(f, title)
  await menuPick(f, 'type')
await f.until(`Bundles is open on ${type}`, async () => (await f.count(`[data-type-pane="${type}"]`)) > 0, 10000)
  // Bundles as the page with it picked (D-538 phase 2 step 4); the page arrives before what's on it is used.
  await f.tick(1500)
}
// A field typed in and kept (CommitField keeps it on Enter).
const typeInto = async (f, label, text) => {
  const sel = `[aria-label="${label}"]`
  await f.until(`${label} is there`, async () => (await f.count(sel)) > 0)
  await (await f.page.$$(sel)).at(-1).click({ clickCount: 3 })
  await f.page.keyboard.type(text)
  await f.key('Enter')
  await f.tick(300)
}
const fieldLabels = (f) => f.read(() => [...document.querySelectorAll('[aria-label^="The field "]')].map((e) => e.getAttribute('aria-label').slice(10)))
const oneStep = async (f, n, what) => {
  await f.until(`${what}: one undo step`, async () => (await steps(f)) === n + 1, 5000)
}

export default [
  {
    name: 'item 4 Settings → card types: the bundles and the ones made here, each with its count; edit opens it, Escape back to Settings',
    seed: DEALS,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await f.until('the spine is drawn', async () => (await f.count('[aria-label="Settings"]')) > 0)
      await (await f.page.$$('[aria-label="Settings"]')).at(-1).click()
      await f.until('Settings is open', async () => (await f.count(WINDOW)) > 0, 10000)
      await f.tick(400)
      await press(f, 'card types')
      await f.until('its card types page', async () => /made here/i.test(await windowSays(f)), 5000)
      // Each count once the cards are read (under load the list can come a moment before them).
      const wants = [/customers1 card/i, /Deals3 cards/, /Leads0 cards/, /Crews1 card/]
      await f.until('the list says each count', async () => { const said = (await windowSays(f)).replace(/\s+/g, ' '); return wants.every((w) => w.test(said)) }, 8000)
      // The six open, a made one edits.
      const deal = await f.read(() => {
        const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => x.textContent.trim() === 'edit' && x.closest('[class*=row], li, div')?.parentElement?.textContent.includes('Deals'))
        b?.click()
        return !!b
      })
      if (!deal) throw new Error('Deals has no edit')
      await f.until('the window is open on Deal', async () => (await view(f)).typesOpen === 'ct-deal', 10000)
      await f.tick(400)
      await f.key('Escape')
      await f.until('back to Settings, its card types page', async () => !(await view(f)).typesOpen && /made here/i.test(await windowSays(f)), 5000)
    },
  },
  {
    name: 'items 5–8, 10, 13 a new type: named, meant, coloured, signed, three fields added, one renamed and moved, each one undo step, ⌘Z in the window; a third on the face refused; deleted, gone from the +',
    seed: DEALS,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await openPlus(f)
      await f.click(`${MENU} [data-key="types"]`)
      await f.until('the card types window is open', async () => (await view(f)).typesOpen && (await f.count(WINDOW)) > 0, 10000)
      await f.tick(400)
      await press(f, '+ new type')
      await f.until('its name field', async () => (await f.count(`[aria-label="The new type's name"]`)) > 0)
      await f.click(`[aria-label="The new type's name"]`)
      await f.page.keyboard.type('Partner')
      await f.key('Enter')
      await f.until('Partner is made and open', async () => (await view(f)).typesOpen === 'ct-partner' && (await f.count('[aria-label="Its name"]')) > 0, 5000)
      await f.tick(400)

      let n = await steps(f)
      await typeInto(f, 'What it means', 'A company we sell through.')
      await oneStep(f, n, 'its meaning')
      n = await steps(f)
      await typeInto(f, 'Its name for many', 'Partners in crime')
      await oneStep(f, n, 'its plural')
      n = await steps(f)
      await f.read(() => [...document.querySelectorAll('[aria-label="Its colour"] button, [aria-label="Its colour"] [role=radio]')][2]?.click())
      await oneStep(f, n, 'its colour')
      n = await steps(f)
      await f.read(() => document.querySelector('[aria-label="Its sign"] button[aria-label="truck"], [aria-label="Its sign"] [title="truck"]')?.click() ?? [...document.querySelectorAll('[aria-label="Its sign"] button')][6]?.click())
      await oneStep(f, n, 'its sign')

      // Fields: text, number, a choice with its values.
      for (const [label, kind, values] of [['Region', 'text'], ['Size', 'number'], ['Tier', 'choice', 'gold, silver']]) {
        n = await steps(f)
        await f.click(`[aria-label="A new field's name"]`)
        await f.page.keyboard.type(label)
        if (kind !== 'text') await press(f, kind)
        if (values) {
          await f.until('its values field', async () => (await f.count(`[aria-label="The new field's values"]`)) > 0)
          await f.click(`[aria-label="The new field's values"]`)
          await f.page.keyboard.type(values)
        }
        await f.key('Enter')
        await f.until(`${label} is added`, async () => (await fieldLabels(f)).includes(label), 5000)
        await oneStep(f, n, `${label} added`)
      }
      if ((await fieldLabels(f)).join() !== 'Region,Size,Tier') throw new Error(`the fields in order: ${await fieldLabels(f)}`)
      // Two on the face (the first two added); the third can't join them: its places offer the badge, the foot and the
      // panel, not the face (D-538 step 1.5).
      await f.click('[aria-label="Where Tier shows"]')
      await f.until('its places are listed', async () => (await f.count('[role=option]')) > 0, 3000)
      const places = await f.read(() => [...document.querySelectorAll('[role=option]')].map((o) => o.textContent.trim()))
      await f.key('Escape')
      await f.tick(200)
      if (places.includes('on the face') || !places.includes('at the foot')) throw new Error(`a third field should not be put on the face: ${places.join(', ')}`)
      // The live card on the right reads the type: its plural nowhere, its name in its badge.
      if (!(await f.read(() => !!document.querySelector('[aria-label="A partner as it shows on a plane"]')))) throw new Error('no live card of Partner')

      n = await steps(f)
      await typeInto(f, 'The field Region', 'Area')
      await f.until('renamed', async () => (await fieldLabels(f)).includes('Area'))
      await oneStep(f, n, 'renamed')
      n = await steps(f)
      await f.click('[aria-label="Move Area down"]')
      await f.until('moved down', async () => (await fieldLabels(f)).join() === 'Size,Area,Tier')
      await oneStep(f, n, 'moved')
      await undo(f)
      await f.until('⌘Z in the window moves it back', async () => (await fieldLabels(f)).join() === 'Area,Size,Tier', 5000)

      // No card of it: deleted after asking; ⌘Z, then deleted for good.
      await press(f, 'delete')
      await f.until('it asks first', async () => /Delete Partner\?/.test(await f.read(() => document.body.textContent)), 3000)
      n = await steps(f)
      await press(f, 'delete the type')
      await oneStep(f, n, 'the type deleted')
      await f.until('the window left it', async () => (await view(f)).typesOpen !== 'ct-partner', 5000)
      await f.key('Escape')
      await f.until('the window closed', async () => !(await view(f)).typesOpen)
      await f.tick(600)
      await openPlus(f)
      await f.until('the + is open', async () => (await f.count(`${MENU} [data-key="ct-deal"]`)) > 0)
      if ((await f.count(`${MENU} [data-key="ct-partner"]`)) > 0) throw new Error('a deleted type is still in the +')
    },
  },
  {
    name: 'item 9 a Founder type, even for an editor: see its type…, the window reads it, nothing to change or delete',
    seed: DEALS,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await rightClick(f, 'Office workers')
      const word = await f.read(() => document.querySelector('[role=menu] [data-key="type"]')?.textContent.trim())
      if (!/see its type/.test(word ?? '')) throw new Error(`a Founder card should say see its type…: ${word}`)
      await menuPick(f, 'type')
      await f.until('Bundles is open on customer', async () => (await f.count('[data-type-pane="customer"]')) > 0, 10000)
      await f.tick(1500)
      const can = await f.read(() => ({
        name: !!document.querySelector('[aria-label="Its name"]'),
        add: !!document.querySelector(`[aria-label="A new field's name"]`),
        del: [...document.querySelectorAll('[role=dialog] button')].some((b) => b.textContent.trim() === 'delete'),
      }))
      if (can.name || can.add || can.del) throw new Error(`the six can't be changed: ${JSON.stringify(can)}`)
    },
  },
  {
    name: 'items 11–13 a field with a value deleted asks first and takes it off the card, one step; a choice turns only into text; a type with cards cannot be deleted',
    seed: DEALS,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await f.until('Acme shows its price', async () => (await cardSays(f, 'Acme deal')).includes('1200') || (await cardSays(f, 'Acme deal')).includes('1,200'))
      await openTypeOf(f, 'Acme deal', 'ct-deal')
      const n = await steps(f)
      await f.click('[aria-label="Delete Price"]')
      await f.until('it asks, saying one card has a value', async () => /1 card has a value/.test(await f.read(() => document.body.textContent)), 3000)
      await press(f, 'delete the field')
      await f.until('Price is gone', async () => !(await fieldLabels(f)).includes('Price'))
      await oneStep(f, n, 'the field deleted')
      // The kinds Stage may turn into.
      await f.click(`[aria-label="Stage's kind"]`)
      await f.tick(300)
      const kinds = await f.read(() => [...document.querySelectorAll('[role=option]')].map((o) => o.textContent.replace('✓', '').trim()))
      if (kinds.sort().join() !== 'long text,one of a few,text') throw new Error(`a choice turns only into text: ${kinds}`)
      await f.key('Escape')
      await f.tick(300)
      const del = await f.read(() => [...document.querySelectorAll('[role=dialog] button')].find((b) => b.textContent.trim() === 'delete'))
      const off = await f.read(() => [...document.querySelectorAll('[role=dialog] button')].find((b) => b.textContent.trim() === 'delete')?.disabled)
      if (!off) throw new Error('a type with cards should not be deletable')
      void del
      await f.key('Escape')
      await f.until('the window closed', async () => !(await view(f)).typesOpen)
      await f.until("Acme's face no longer shows the price", async () => !/1,?200/.test(await cardSays(f, 'Acme deal')), 5000)
    },
  },
  {
    name: "items 14–15 a made type's card from the +: named with Enter kept, Tab makes the next beside it, Escape on nothing takes it away; its face its badge and values",
    seed: DEALS,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const face = await cardSays(f, 'Acme deal')
      if (!/deal/i.test(face) || !face.includes('signed')) throw new Error(`Acme's face should show its badge and stage: ${face}`)
      await openPlus(f)
      const before = (await cardsShown(f)).length
      await f.click(`${MENU} [data-key="ct-deal"]`)
      const s = await f.until('a deal was made, its title typed in', async (s) => s.cardSelected && (await cardsShown(f)).length === before + 1)
      const first = s.cardSelected
      await f.until('its title field has the keyboard', () => f.read(() => document.activeElement?.getAttribute('aria-label') === 'Title'))
      await f.page.keyboard.type('Globex deal')
      await f.page.keyboard.press('Tab')
      await f.until('Tab made the next deal', async () => (await view(f)).cardSelected !== first && (await cardsShown(f)).length === before + 2, 5000)
      const second = (await view(f)).cardSelected
      await f.until('its title field has the keyboard', () => f.read(() => document.activeElement?.getAttribute('aria-label') === 'Title'))
      await f.key('Escape')
      await f.until('nothing typed: it went', async () => !(await cardsShown(f)).includes(second), 5000)
      const kept = await f.read((sel) => [...document.querySelectorAll(sel)].at(-1)?.textContent ?? '', `[data-target="card:${first}"]`)
      if (!kept.includes('Globex deal') || !/deal/i.test(kept)) throw new Error(`the first deal kept its name and badge: ${kept}`)
    },
  },
  {
    name: "item 16 a made type's card duplicated and pasted keeps its type and values; its right-click comments",
    seed: DEALS,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await rightClick(f, 'Acme deal')
      const items = await f.read(() => [...document.querySelectorAll('[role=menu] [data-key]')].map((e) => e.dataset.key))
      if (!items.includes('comment')) throw new Error(`its right-click should comment: ${items}`)
      const before = await cardsShown(f)
      const n = await steps(f)
      await menuPick(f, 'dup')
      await f.until('a copy, one step', async () => (await cardsShown(f)).length === before.length + 1 && (await steps(f)) === n + 1, 5000)
      const copy = (await cardsShown(f)).find((id) => !before.includes(id))
      const said = await f.read((sel) => [...document.querySelectorAll(sel)].at(-1)?.textContent ?? '', `[data-target="card:${copy}"]`)
      if (!/deal/i.test(said) || !said.includes('signed') || !/1,?200/.test(said)) throw new Error(`the copy keeps its type and values: ${said}`)
      // ⌘C then ⌘V.
      await (await f.page.$$(cardSel(f, 'Acme deal'))).at(-1).click()
      await f.tick(300)
      await chord(f, 'c')
      const mid = await cardsShown(f)
      await chord(f, 'v')
      await f.until('pasted', async () => (await cardsShown(f)).length === mid.length + 1, 5000)
      const pasted = (await cardsShown(f)).find((id) => !mid.includes(id))
      const p = await f.read((sel) => [...document.querySelectorAll(sel)].at(-1)?.textContent ?? '', `[data-target="card:${pasted}"]`)
      if (!/deal/i.test(p) || !p.includes('signed')) throw new Error(`the pasted one keeps its type and values: ${p}`)
    },
  },
  {
    name: "items 17–18 a made type's card given another from its panel: what matches carries over, the rest into its notes, one step; one held can't",
    seed: DEALS,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      await (await f.page.$$(cardSel(f, 'Acme deal'))).at(-1).click()
      await f.until("Acme's panel", async () => (await f.read((sel) => [...document.querySelectorAll(sel)].at(-1)?.textContent.includes('Acme deal') ?? false, PANEL)), 5000)
      await f.tick(400)
      await press(f, 'change type')
      await f.until('the window asks first', async () => /Make Acme deal/.test(await windowSays(f)), 10000)
      await f.tick(400)
      const offered = await f.read((w) => [...document.querySelectorAll(`${w} button, ${w} [role=tab], ${w} [role=radio]`)].map((e) => e.textContent.trim().toLowerCase()), WINDOW)
      if (offered.includes('crew') || offered.includes('package')) throw new Error(`one that holds nothing is offered no holder: ${offered}`)
      await press(f, 'lead')
      await f.until('it says what carries over', async () => /Carried over: Stage/.test(await windowSays(f)) && /Into its notes: Price/.test(await windowSays(f)), 3000)
      const n = await steps(f)
      await press(f, 'make it a lead')
      await f.until('Acme is a lead, still signed', async () => /lead/i.test(await cardSays(f, 'Acme deal')) && (await cardSays(f, 'Acme deal')).includes('signed'), 5000)
      await oneStep(f, n, 'its type changed')
      await f.until('its price in its notes', async () => /Price: 1200/.test(await f.read((sel) => [...document.querySelectorAll(sel)].at(-1)?.textContent ?? '', PANEL)), 5000)
      await f.key('Escape')
      await f.tick(600)

      await rightClick(f, 'Held deal')
      await menuPick(f, 'retype')
      await f.until('the window asks first', async () => /Make Held deal/.test(await windowSays(f)), 10000)
      await f.tick(400)
      await press(f, 'lead')
      await f.until("it says it can't, in a package", async () => /can't, as it is in a package/.test(await windowSays(f)), 3000)
      const go = await f.read(() => [...document.querySelectorAll('[role=dialog] button')].find((b) => b.textContent.trim().startsWith('make it'))?.disabled)
      if (!go) throw new Error('its go should be off')
    },
  },
]
