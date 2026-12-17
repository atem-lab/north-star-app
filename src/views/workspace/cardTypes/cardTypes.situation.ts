// Card types made by people (D-499 step 3.1, docs/specs/card-types.md) as situations (D-472, docs/specs/situations.md):
// the window opened from a plane's `+`, a type named in it, and that type's card in the `+`; a viewer reads the types,
// and an editor reads the Founder pack's (`see its type…`, never `edit`); Settings' page of them, opening one over itself.
import type { Situation } from '../../../situations/situation'

// Pressed in the page by its selector: the menu's rows and the side list's item say their words in capitals.
const click = (sel: string) => {
  const all = document.querySelectorAll<HTMLElement>(sel)
  all[all.length - 1]?.click()
  return all.length > 0
}

// A right-click on the plane's last card (a customer, problem or idea of the Founder pack on 01 Lunch).
const rightClickLastCard = () => {
  const card = [...document.querySelectorAll('[data-target^="card:"]')].at(-1)
  const r = card?.getBoundingClientRect()
  if (r) card!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 2 }))
}
// The menu's row for the card's type, and what it says (its label, without its icon's words).
const TYPE_ROW = '[role=menu] [data-key="type"]'
const rowWords = (sel: string) => document.querySelector(sel)?.textContent?.trim().toLowerCase() ?? ''

const situations: Situation[] = [
  {
    name: 'card types: a type made from the + joins the +',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    sees: "01 Lunch in focus; the + menu's `card types…` opens the window on the customer, `+ new type` named Partner makes it, and Partner joins the + as a small card in its colour.",
    steps: async (s) => {
      await s.sees('Office workers')
      await s.press('Add to the plane')
      await s.until('the + menu should offer card types…', () => s.read(() => !!document.querySelector('[data-learn="plus-menu"] [data-key="types"]')))
      await s.read(click, '[data-learn="plus-menu"] [data-key="types"]')
      await s.sees('Founder pack')
      await s.press('+ new type')
      await s.type('Partner\n')
      await s.until('the window should show Partner', () => s.read(() => !!document.querySelector('[aria-label="Its name"]')))
      await s.key('Escape')
      await s.until('the window should close', () => s.read(() => !document.querySelector('[role=dialog]')))
      await s.press('Add to the plane')
      await s.until('Partner should be in the +', () => s.read(() => !!document.querySelector('[data-learn="plus-menu"] [data-key="ct-partner"]')))
    },
    from: 'D-499',
  },
  {
    name: 'card types: a viewer reads them and changes nothing',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { person: 'viewer' },
    sees: "A viewer's right-click on a card offers `see its type…`; the window reads the card's type, with no `+ new type` and nothing to type in.",
    steps: async (s) => {
      await s.sees('Office workers')
      await s.read(rightClickLastCard)
      await s.until('its menu should offer its type', () => s.read((sel) => !!document.querySelector(sel), TYPE_ROW))
      s.check('a viewer should be offered see its type…', (await s.read(rowWords, TYPE_ROW)) === 'see its type…')
      await s.read(click, TYPE_ROW)
      await s.sees('Founder pack')
      s.check('a viewer should get no + new type', !(await s.read(() => document.body.textContent?.toLowerCase().includes('+ new type'))))
    },
    from: 'D-499',
  },
  {
    name: "card types: an editor reads the Founder pack's types, never edits them",
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    sees: "An editor's right-click on a card of the Founder pack offers `see its type…` (only a workspace's own type offers `edit its type…`); the window reads it, with `+ new type` in its list.",
    steps: async (s) => {
      await s.sees('Office workers')
      await s.read(rightClickLastCard)
      await s.until('its menu should offer its type', () => s.read((sel) => !!document.querySelector(sel), TYPE_ROW))
      s.check("an editor should be offered see its type… on a Founder pack's card", (await s.read(rowWords, TYPE_ROW)) === 'see its type…')
      await s.read(click, TYPE_ROW)
      await s.sees('Founder pack')
      await s.sees('+ new type')
    },
    from: 'D-499',
  },
  {
    name: 'card types: Settings lists them and opens one over itself',
    system: 'settings',
    page: 'workspace',
    path: '/workspaces/pazar',
    sees: 'Settings → card types: the Founder pack with each type’s count, `made here` with `+ new type`; a type’s `open` shows it in the card types window over Settings, and Escape comes back to the list.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      // The gear says who waits to join after its name (`Settings, 1 waiting`).
      await s.until('the gear should be there', () => s.read(() => !!document.querySelector('button[aria-label^="Settings"]')))
      await s.read(() => (document.querySelector('button[aria-label^="Settings"]') as HTMLElement).click())
      await s.press('card types')
      await s.sees('Founder pack')
      await s.sees('+ new type')
      const dialogs = () => s.read(() => document.querySelectorAll('[role=dialog]').length)
      const settings = await dialogs()
      // The customers' row's `open`.
      await s.read(() => {
        const rows = [...document.querySelectorAll('[role=dialog] button')].filter((b) => b.textContent?.trim().toLowerCase() === 'open')
        ;(rows[0] as HTMLElement | undefined)?.click()
      })
      await s.until('the card types window should open over Settings', async () => (await dialogs()) > settings)
      await s.sees('a group of people')
      await s.key('Escape')
      await s.until('Escape should close only the card types window', async () => (await dialogs()) === settings)
      await s.sees('Founder pack')
    },
    covers: ['path:settings/types'],
    from: 'D-499',
  },
]

export default situations
