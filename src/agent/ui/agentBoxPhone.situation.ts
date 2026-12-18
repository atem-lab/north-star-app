// The agent's box and orb by touch (D-516, docs/specs/panels.md step 6) as situations (D-472): on a phone over the HUD's
// bar, a panel taking the screen over it; on a tablet dragged to an edge by a finger.
import type { Situation } from '../../situations/situation'

const box = () => {
  const r = document.querySelector('[data-agent-input]')?.closest('[data-agent]')?.getBoundingClientRect()
  return r ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: innerWidth, h: innerHeight } : null
}
const ORB = '[data-learn="agent-orb"]'

const situations: Situation[] = [
  {
    name: 'the agent on a phone, over the bar',
    system: 'agent',
    page: 'workspace',
    path: '/workspaces/pazar?agentStub=1&agent=open',
    given: { device: 'phone' },
    sees: 'The box at the foot, over the paper bar and beside the orb; neither covers the bar or the other.',
    steps: async (s) => {
      await s.until('the bar should come', () => s.read(() => !!document.querySelector('[data-phone-bar]')))
      await s.until('the box should stand over the bar, beside the orb', async () => {
        const b = await s.read(box)
        const at = await s.read((sel) => ({ bar: document.querySelector('[data-phone-bar]')!.getBoundingClientRect().top, orb: document.querySelector(sel)!.getBoundingClientRect().left }), ORB)
        return !!b && b.bottom <= at.bar && b.right <= at.orb && b.left >= 0
      })
    },
    from: 'D-516',
  },
  {
    name: 'a place on a phone, its tools on the bar',
    system: 'places',
    page: 'workspace',
    path: '/workspaces/pazar?page=docs',
    given: { device: 'phone' },
    sees: 'Docs over the whole screen but the paper bar, which makes a folder, writes and uploads; no arrows to make it wider.',
    steps: async (s) => {
      await s.until('Docs should fill the screen over the bar', () =>
        s.read(() => {
          const c = document.querySelector('aside[aria-label="Docs"]')?.getBoundingClientRect()
          const bar = document.querySelector('[data-phone-bar]')
          const b = bar?.getBoundingClientRect()
          return !!c && !!b && c.left === 0 && c.right === innerWidth && Math.abs(c.bottom - b.top) < 1 && !!bar!.querySelector('button[aria-label="New folder"]')
        }),
      )
      s.check('there should be no arrows', await s.read(() => !document.querySelector('button[aria-label="full"]')))
    },
    from: 'D-516',
  },
]

export default situations
