// The phone's bar (D-511, its part in hud.parts.ts) as situations (D-472, docs/specs/situations.md): on a phone the
// workspaces page's HUD is a bar at the foot, fetched only there; slow, the foot is empty until it comes; failing, the
// page goes on without it.
import type { Situation } from '../../situations/situation'

const bar = () => !!document.querySelector('[data-phone-bar]')

const situations: Situation[] = [
  {
    name: 'the phone’s bar comes slowly',
    system: 'hud',
    page: 'workspaces',
    path: '/workspaces',
    given: { device: 'phone', faults: ['code:phone’s bar:slow:3000'] },
    sees: 'On a phone, the workspaces page with nothing at its foot, then the paper bar once its code is here.',
    steps: async (s) => {
      await s.sees('Your workspaces')
      s.check('no bar while its code comes', !(await s.read(bar)))
      await s.until('the bar should come', () => s.read(bar), 8000)
    },
    covers: ['part:the phone’s bar:waits'],
    from: 'D-511',
  },
  {
    name: 'the phone’s bar can’t come',
    system: 'hud',
    page: 'workspaces',
    path: '/workspaces',
    given: { device: 'phone', faults: ['code:phone’s bar:fails'] },
    sees: 'On a phone, the workspaces page with no bar at its foot; the page itself is still there.',
    steps: async (s) => {
      await s.sees('Your workspaces')
      // Long enough for the bar to have come were it able to (the slow one's comes at once without its fault).
      await s.read(() => new Promise<void>((done) => setTimeout(done, 2000)))
      s.check('no bar when its code can’t come', !(await s.read(bar)))
    },
    covers: ['part:the phone’s bar:fails'],
    from: 'D-511',
  },
]

export default situations
