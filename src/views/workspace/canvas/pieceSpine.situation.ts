// A piece's spine (D-500, docs/specs/piece-spine.md) as situations (D-472, docs/specs/situations.md): a piece in edit,
// its spine black with the name typed there and its box unchanged; zoomed out, a small piece's name a flag.
import type { Situation } from '../../../situations/situation'

type Mouse = { move: (x: number, y: number) => Promise<void>; wheel: (o: { deltaY: number }) => Promise<void> }
const mouseOf = (page: unknown) => (page as { mouse: Mouse }).mouse
const LUNCH = '[data-target="plane:p-lunch"]'

const situations: Situation[] = [
  {
    name: 'a piece in edit wears a black spine',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    sees: '01 Lunch pointed at, `edit` on its left edge: the edge turns black, its name a field typed up it, and the piece keeps its box.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      const box = () => s.read((sel) => { const r = document.querySelector(sel)!.getBoundingClientRect(); return [r.x, r.y, r.width, r.height] }, LUNCH)
      const before = await box()
      await mouseOf(s.page).move(before[0] + before[2] / 2, before[1] + before[3] / 2)
      await s.until('its spine should open', () => s.read((sel) => !!document.querySelector(`${sel} button[aria-label="edit"]`), LUNCH))
      await s.press('edit')
      await s.until('it should be in edit, its name a field on the spine', () => s.read((sel) => !!document.querySelector(`${sel}[data-editing] [data-editing] input`), LUNCH))
      const after = await box()
      s.check('its box should not change in edit', before.every((v, i) => Math.abs(v - after[i]) < 0.5))
    },
    from: 'D-500',
  },
  {
    name: 'a small piece flies its name as a flag',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    sees: 'Zoomed out until a piece is small on the screen: its spine thins to a line and its name flies as a flag over its top-left.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      const m = mouseOf(s.page)
      await m.move(20, 400)
      const flagged = () => s.read(() => !!document.querySelector('[data-target^="plane:"] [data-flag]'))
      for (let i = 0; i < 30 && !(await flagged()); i++) {
        await m.wheel({ deltaY: 200 })
        await new Promise((r) => setTimeout(r, 200))
      }
      await s.until('a piece should fly a flag', flagged)
    },
    from: 'D-500',
  },
]

export default situations
