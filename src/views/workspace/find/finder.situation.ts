// The finder's window (D-495): its code coming slowly or not at all, and a search that finds nothing, as situations
// (D-472, docs/specs/situations.md).
import type { Situation } from '../../../situations/situation'

const situations: Situation[] = [
  {
    name: 'the finder’s window comes slowly',
    system: 'finder',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:finder:slow:3000'] },
    sees: 'The compass pressed: it works (its rule running) until the window is here, then the field to find in.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      await s.press('Find and go to')
      await s.until('the compass should be at work', () => s.read(() => !!document.querySelector('button[data-working]')))
      await s.until('the finder should open', () => s.read(() => !!document.querySelector('input[aria-label="Find"]')), 8000)
    },
    covers: ['part:finder: the window:waits'],
    from: 'D-495',
  },
  {
    name: 'the finder’s window can’t come',
    system: 'finder',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:finder:fails'] },
    sees: 'The compass pressed: no finder, and at the foot “The finder didn’t open” with why; the canvas goes on.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      await s.press('Find and go to')
      await s.sees('The finder didn’t open')
      s.check('no finder should be open', !(await s.read(() => !!document.querySelector('input[aria-label="Find"]'))))
    },
    covers: ['part:finder: the window:fails'],
    from: 'D-495',
  },
  {
    name: 'the finder finds nothing',
    system: 'finder',
    page: 'workspace',
    path: '/workspaces/pazar',
    sees: 'Typed “zzqx”: the list says nothing in Pazar has it, the preview empty.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      await s.press('Find and go to')
      await s.until('the finder should open', () => s.read(() => !!document.querySelector('input[aria-label="Find"]')), 8000)
      await s.type('zzqx')
      await s.sees('has “zzqx”')
    },
    covers: ['said:src/views/workspace/find/FindModal.tsx:Empty'],
    from: 'D-495',
  },
  {
    name: 'the finder, nothing typed, shows what is in a page',
    system: 'finder',
    page: 'workspace',
    path: '/workspaces/pazar',
    sees: 'The compass pressed, Tasks picked under “beside the canvas”: the preview lists the open tasks due soonest, no big icon.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      await s.press('Find and go to')
      await s.until('the finder should open', () => s.read(() => !!document.querySelector('input[aria-label="Find"]')), 8000)
      for (let i = 0; i < 20 && !(await s.read(() => !!document.querySelector('[role="option"][aria-selected="true"]')?.textContent?.startsWith('Tasks'))); i++) await s.key('ArrowDown')
      await s.sees('9 open tasks')
      s.check('the preview should hold rows, not an icon', await s.read(() => !document.querySelector('[class*="preview"] [class*="stage"] > div > svg') && document.querySelectorAll('[class*="insideRow"]').length > 0))
    },
    from: 'D-495',
  },
  {
    name: 'the finder over a place and a card’s panel',
    system: 'finder',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch&place=docs',
    sees: 'Docs open on the left, a card’s panel on the right, the compass pressed: the finder’s window whole over both, never under them.',
    steps: async (s) => {
      const columns = () => s.read(() => document.querySelectorAll('aside[role="dialog"]').length)
      await s.until('Docs should be open', async () => (await columns()) === 1)
      await s.until('the card should be there to press', () => s.read(() => !!document.querySelector('[data-target="card:i-shelf"]')))
      // The card of the plane in focus: the last one drawn (the canvas's picture has one too).
      const at = () =>
        s.read(() => {
          const r = [...document.querySelectorAll('[data-target="card:i-shelf"]')].pop()!.getBoundingClientRect()
          return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
        })
      let was = await at()
      await s.until('the plane should come to rest', async () => {
        const now = await at()
        const still = now.x === was.x && now.y === was.y
        was = now
        return still
      })
      await (s.page as { mouse: { click: (x: number, y: number) => Promise<void> } }).mouse.click(was.x, was.y)
      await s.until('the card’s panel should be open too', async () => (await columns()) === 2)
      await s.press('Find and go to')
      await s.until('the finder should open', () => s.read(() => !!document.querySelector('input[aria-label="Find"]')), 8000)
      // Just inside each corner, what is on top is the finder's own.
      await s.until('the finder should lie whole over the columns', () =>
        s.read(() => {
          const el = document.querySelector('[role="dialog"][aria-label="Find"]')
          if (!el) return false
          const r = el.getBoundingClientRect()
          const spots = [r.left + 8, r.right - 8].flatMap((x) => [r.top + 8, r.bottom - 8].map((y) => [x, y]))
          return spots.every(([x, y]) => el.contains(document.elementFromPoint(x, y)))
        }), 5000)
    },
    from: 'D-516',
  },
]

export default situations
