// Card types made by people (D-499 step 3.1, docs/specs/card-types.md) as situations (D-472, docs/specs/situations.md):
// the window opened from a plane's `+`, a type named in it, and that type's card in the `+`; a viewer reads the types.
import type { Situation } from '../../../situations/situation'

// Pressed in the page by its selector: the menu's rows and the side list's item say their words in capitals.
const click = (sel: string) => {
  const all = document.querySelectorAll<HTMLElement>(sel)
  all[all.length - 1]?.click()
  return all.length > 0
}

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
    sees: "A viewer's right-click on a card offers `edit its type…`; the window reads the customer, with no `+ new type` and nothing to type in.",
    steps: async (s) => {
      await s.sees('Office workers')
      await s.read(() => {
        const card = [...document.querySelectorAll('[data-target^="card:"]')].at(-1)
        const r = card?.getBoundingClientRect()
        if (r) card!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 2 }))
      })
      await s.until('its menu should offer edit its type…', () => s.read(() => !!document.querySelector('[role=menu] [data-key="type"]')))
      await s.read(click, '[role=menu] [data-key="type"]')
      await s.sees('Founder pack')
      s.check('a viewer should get no + new type', !(await s.read(() => document.body.textContent?.toLowerCase().includes('+ new type'))))
    },
    from: 'D-499',
  },
]

export default situations
