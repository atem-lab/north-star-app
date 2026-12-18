// A workspace's phone bar (D-511, its part in spine.parts.ts) as situations (D-472, docs/specs/situations.md): on a
// phone the spine is a bar at the foot, fetched only there; slow, the foot is empty until it comes; failing, the canvas
// goes on without it.
import type { Situation } from '../../../situations/situation'

const bar = () => !!document.querySelector('[data-phone-bar]')

const situations: Situation[] = [
  {
    name: 'a workspace’s phone bar comes slowly',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { device: 'phone', faults: ['code:workspace’s phone bar:slow:3000'] },
    sees: 'On a phone, the canvas with nothing at its foot, then the paper bar once its code is here.',
    steps: async (s) => {
      await s.until('the canvas should be drawn', () => s.read(() => !!document.querySelector('[data-target^="plane:"]')))
      s.check('no bar while its code comes', !(await s.read(bar)))
      await s.until('the bar should come', () => s.read(bar), 8000)
    },
    covers: ['part:the workspace’s phone bar:waits'],
    from: 'D-511',
  },
  {
    name: 'a workspace’s phone bar can’t come',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { device: 'phone', faults: ['code:workspace’s phone bar:fails'] },
    sees: 'On a phone, the canvas with no bar at its foot; the pieces are still there.',
    steps: async (s) => {
      await s.until('the canvas should be drawn', () => s.read(() => !!document.querySelector('[data-target^="plane:"]')))
      // Long enough for the bar to have come were it able to (the slow one's comes at once without its fault).
      await s.read(() => new Promise<void>((done) => setTimeout(done, 2000)))
      s.check('no bar when its code can’t come', !(await s.read(bar)))
    },
    covers: ['part:the workspace’s phone bar:fails'],
    from: 'D-511',
  },
]

export default situations
