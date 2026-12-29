// A viewer and a workspace's own types (the user's card types test list, item 38): on a made type's card, its right-click
// offers `see its type…`, the window reads the type with nothing to add, delete or type in; and its panel shows the
// card's values without letting them change. A flow is signed in as the owner, so this is a situation (D-472).
import type { Situation } from '../../../situations/situation'

type S = Parameters<NonNullable<Situation['steps']>>[0]

const ROUTE = '[data-target="card:w-route"]'
const TYPE_ROW = '[role=menu] [data-key="type"]'
const DAY = 'aside[role=dialog] [aria-label="Day"]'

// A real press (or right-press) on Morning round, on its band: it holds cards.
const pressRoute = async (s: S, button: 'left' | 'right') => {
  const at = await s.read((sel) => {
    const el = [...document.querySelectorAll<HTMLElement>(sel)].at(-1)
    const r = (el?.querySelector('[data-learn="package-band"]') ?? el)?.getBoundingClientRect()
    return r && { x: r.x + r.width / 2, y: r.y + Math.min(r.height / 2, 30) }
  }, ROUTE)
  if (at) await (s.page as { mouse: { click: (x: number, y: number, o?: object) => Promise<void> } }).mouse.click(at.x, at.y, { button })
  return !!at
}

// What in the window could change something: a field to type in, a button that adds or deletes, a choice or a tick.
const changers = () => {
  const w = document.querySelector('[role=dialog]')
  if (!w) return ['no window']
  const words = (e: Element) => e.textContent?.trim().toLowerCase() ?? ''
  return [
    ...[...w.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea, [contenteditable=true]')].filter((e) => !(e as HTMLInputElement).readOnly && !(e as HTMLInputElement).disabled).map((e) => `field ${e.getAttribute('aria-label')}`),
    ...[...w.querySelectorAll<HTMLButtonElement>('button')].filter((b) => !b.disabled && /^(delete|\+ new type|\+ bring types in|add|\+ add)/.test(words(b))).map((b) => `button ${words(b)}`),
    ...[...w.querySelectorAll<HTMLElement>('[role=radio], [role=checkbox], [role=switch]')].filter((e) => !(e as HTMLButtonElement).disabled && e.getAttribute('aria-disabled') !== 'true').map((e) => `pick ${e.getAttribute('aria-label') ?? words(e)}`),
  ]
}

const situations: Situation[] = [
  {
    name: "card types: a viewer sees a made type's card, its type and its values, and changes none",
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-product',
    given: { person: 'viewer' },
    sees: "A viewer's right-click on Morning round (a Route, Pazar's own type) offers `see its type…`; the window reads Route with nothing to type in, add or delete; Morning round's panel shows Day as Monday, which can't be typed over.",
    steps: async (s) => {
      await s.sees('Morning round')
      await s.until('its menu should offer its type', async () => (await s.read((sel) => !!document.querySelector(sel), TYPE_ROW)) || (await pressRoute(s, 'right'), false))
      s.check('a viewer should be offered see its type…', (await s.read((sel) => document.querySelector(sel)?.textContent?.trim().toLowerCase(), TYPE_ROW)) === 'see its type…')
      await s.read((sel) => [...document.querySelectorAll<HTMLElement>(sel)].at(-1)?.click(), TYPE_ROW)
      await s.until('Bundles should read Route', () => s.read(() => /A round of deliveries/.test(document.querySelector('[data-type-pane]')?.textContent ?? '')))
      const can = await s.read(changers)
      s.check(`nothing in the window should change the type for a viewer: ${can.join('; ')}`, can.length === 0)
      s.check('a viewer should get no + new type', !(await s.read(() => document.body.textContent?.toLowerCase().includes('+ new type'))))
      await s.read(() => [...document.querySelectorAll<HTMLElement>('[aria-label="Close Bundles"]')].at(-1)?.click())
      await s.until('Bundles should close', () => s.read(() => !document.querySelector('[role=dialog]:not(aside)')))
      await s.until("Morning round's panel should open", async () => (await s.read((sel) => !!document.querySelector(sel), DAY)) || (await pressRoute(s, 'left'), false))
      s.check('its Day should read Monday', (await s.read((sel) => document.querySelector<HTMLInputElement>(sel)?.value, DAY)) === 'Monday')
      s.check('its Day should be read only for a viewer', !!(await s.read((sel) => document.querySelector<HTMLInputElement>(sel)?.readOnly, DAY)))
      await s.read((sel) => {
        const f = document.querySelector<HTMLInputElement>(sel)
        f?.focus()
        f?.select()
      }, DAY)
      await s.type('Friday')
      await s.key('Enter')
      s.check('typing over it should change nothing', (await s.read((sel) => document.querySelector<HTMLInputElement>(sel)?.value, DAY)) === 'Monday')
      s.check('nothing should be refused: nothing was written', !(await s.read(() => document.body.textContent?.includes('the server refused it'))))
    },
    from: 'D-499',
  },
]

export default situations
