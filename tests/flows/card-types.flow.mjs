// Card types made by people (D-499 step 3.1; docs/specs/card-types.md §9, step 3.7) in the real app, on the situations'
// stage (Firebase in memory): the `+`'s `card types…` opens the window, a type is named there and joins the `+`, a card
// of it is made and named as the six's are and ⌘Z takes it away; a card's right-click `edit its type…` opens the window
// on its type; a card's type changed on a workspace kept in `cards` (as every live one is, D-499's move), one undo step
// that ⌘Z takes back.
import { LUNCH, lunchFocus } from './seeds/lunch.mjs'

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
]
