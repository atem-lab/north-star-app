// The agent's panel beside its orb (D-535, docs/specs/agent-live.md) as situations (D-472): opened at its address, its
// page, and in a narrow window.
import { restingAt, type Situation } from '../../situations/situation'

const BOX = '[data-learn=agent-box]'
const ORB = '[data-learn=agent-orb]'
const pageOf = (s: { page: unknown }) => s.page as { setViewport: (v: { width: number; height: number }) => Promise<void> }

// The box never lies over the orb's corner.
const apart = ([box, orb]: readonly [string, string]) => {
  const [b, o] = [document.querySelector(box)!.getBoundingClientRect(), document.querySelector(orb)!.getBoundingClientRect()]
  return b.right <= o.left || b.left >= o.right || b.bottom <= o.top || b.top >= o.bottom
}

const situations: Situation[] = [
  {
    name: 'the agent’s box over the canvas’s foot',
    system: 'agent',
    page: 'workspace',
    path: '/workspaces/pazar?agent=open',
    sees: 'The panel beside the orb in the corner, neither over the other: what it noticed, what it can do, its field.',
    steps: async (s) => {
      await s.until('the box should be open', () => s.read((b) => !!document.querySelector(b), BOX))
      s.check('the box should leave the orb its corner', await s.read(apart, [BOX, ORB] as const))
    },
    from: 'D-516',
  },
  {
    name: 'the agent’s box beside Docs in a narrow window',
    system: 'agent',
    page: 'workspace',
    path: '/workspaces/pazar?place=docs&focus=p-lunch&agent=open',
    sees: 'Docs on the left, too little canvas beside it for the panel beside the orb: the panel stands clear of the orb, both whole in the window.',
    steps: async (s) => {
      await pageOf(s).setViewport({ width: 800, height: 700 })
      await s.until('the box should be open', () => s.read((b) => !!document.querySelector(b), BOX))
      // Once the box is laid out in the narrowed window and it and the orb have stopped moving.
      await s.until('the box should fit the narrow window', () => s.read((b) => document.querySelector(b)!.getBoundingClientRect().right <= innerWidth, BOX))
      await s.until('the panel should come to stand clear of the orb', () => s.read(apart, [BOX, ORB] as const))
      await restingAt(s, BOX)
      await restingAt(s, ORB)
      s.check('the panel should stay clear of the orb', await s.read(apart, [BOX, ORB] as const))
    },
    from: 'D-516',
  },
  {
    name: 'the agent over the whole window',
    system: 'agent',
    page: 'workspace',
    path: '/workspaces/pazar?agent=full',
    sees: 'Its page beside the spine: what needs you, the field, what it can do, made and knows; the orb sits at its head.',
    steps: async (s) => {
      await s.until('the agent should be the whole window', () => s.read((b) => document.querySelector(b)?.getBoundingClientRect().top === 0, BOX))
      s.check('the orb should still be there', await s.read((o) => !!document.querySelector(o), ORB))
    },
    from: 'D-516',
  },
  {
    name: 'the agent’s panel comes slowly',
    system: 'agent',
    page: 'workspace',
    path: '/workspaces/pazar?agent=open',
    given: { faults: ['code:agent panel:slow:3000'] },
    sees: 'The orb awake in its corner, then its panel beside it.',
    steps: async (s) => {
      await s.until('the orb should be there first', () => s.read(([o, b]) => !!document.querySelector(o) && !document.querySelector(b), [ORB, BOX] as const))
      await s.until('the panel should come', () => s.read((b) => !!document.querySelector(b), BOX), 10_000)
    },
    covers: ['part:agent panel:waits'],
    from: 'D-535',
  },
  {
    name: 'the agent’s panel can’t come',
    system: 'agent',
    page: 'workspace',
    path: '/workspaces/pazar?agent=open',
    given: { faults: ['code:agent panel:fails'] },
    sees: 'The orb says it couldn’t come and stays where it is, to be pressed again.',
    steps: async (s) => {
      await s.until('the orb should say so', () => s.read((o) => /couldn’t|couldn't/.test(document.querySelector(o)?.parentElement?.closest('[data-side]')?.textContent ?? ''), ORB))
    },
    covers: ['part:agent panel:fails'],
    from: 'D-535',
  },
]

export default situations
