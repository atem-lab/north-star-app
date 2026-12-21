// The agent's box and its orb (D-516, docs/specs/panels.md) as situations (D-472): opened at its address over the
// canvas's foot, the whole window, and beside a card's panel.
import { restingAt, type Situation } from '../../situations/situation'

const BOX = '[data-learn=agent-box]'
const ORB = '[data-learn=agent-orb]'
const pageOf = (s: { page: unknown }) => s.page as { setViewport: (v: { width: number; height: number }) => Promise<void> }

// The box never lies over the orb's corner.
const apart = ([box, orb]: readonly [string, string]) => {
  const [b, o] = [document.querySelector(box)!.getBoundingClientRect(), document.querySelector(orb)!.getBoundingClientRect()]
  return b.right <= o.left || b.bottom <= o.top
}

const situations: Situation[] = [
  {
    name: 'the agent’s box over the canvas’s foot',
    system: 'agent',
    page: 'workspace',
    path: '/workspaces/pazar?agent=open',
    sees: 'The box in the middle of the canvas’s foot with a few things to ask, the orb on its own in the corner.',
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
    sees: 'Docs on the left, too little canvas beside it for the box beside the orb: the box stands over the orb, never under it, the orb lifted over the plane’s dock as it is.',
    steps: async (s) => {
      await pageOf(s).setViewport({ width: 800, height: 700 })
      await s.until('the box should be open', () => s.read((b) => !!document.querySelector(b), BOX))
      // Once the box is laid out in the narrowed window and it and the orb have stopped moving.
      await s.until('the box should fit the narrow window', () => s.read((b) => document.querySelector(b)!.getBoundingClientRect().right <= innerWidth, BOX))
      await restingAt(s, BOX)
      await restingAt(s, ORB)
      s.check('the box should leave the orb its corner', await s.read(apart, [BOX, ORB] as const))
    },
    from: 'D-516',
  },
  {
    name: 'the agent over the whole window',
    system: 'agent',
    page: 'workspace',
    path: '/workspaces/pazar?agent=full',
    sees: 'The conversation in the middle of the window, its chats at the left; the orb stays in its corner.',
    steps: async (s) => {
      await s.until('the agent should be the whole window', () => s.read((b) => document.querySelector(b)?.getBoundingClientRect().top === 0, BOX))
      s.check('the orb should still be there', await s.read((o) => !!document.querySelector(o), ORB))
    },
    from: 'D-516',
  },
]

export default situations
