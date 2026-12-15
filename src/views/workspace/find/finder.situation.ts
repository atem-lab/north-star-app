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
]

export default situations
