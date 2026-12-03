// Where `npm run check:flows` starts (scripts/check-flows.mjs, tests/flows/): a made-up workspace and the part of the app it
// shows, as a lesson's scene is, but with no steps: the check presses real keys and clicks, and moves the clock itself.
// Opened as `demo.html#flow=<id>`. Kept apart from the lessons' scenes (sceneList.ts): a lesson changing its demo never
// moves a flow's ground.
import { inFocus, type Scene } from './director'
import { PLANE_K, base, focusRoute, moved, smallPlane } from './fixtures/kit'

const stage = (s: Omit<Scene, 'length' | 'poster' | 'cursor' | 'steps'> & Partial<Pick<Scene, 'cursor'>>): Scene => ({ length: 0, poster: 0, cursor: inFocus(0, 0), steps: [], ...s })

export const FLOW_STAGES: Record<string, Scene> = {
  // 01 Lunch in focus (the HUD there): a customer, the problem they have and the idea that solves it, one under another,
  // linked.
  'plane-focus': stage({
    id: 'plane-focus',
    // With the links between them (e-1: the idea solves the problem; e-8: the problem is the customer's).
    fixture: smallPlane([moved('c-office', PLANE_K, 0, 0), moved('r-greasy', PLANE_K, 0, 150), moved('i-preorder', PLANE_K, 0, 300)], {
      edges: base.edges.filter((e) => e.id === 'e-1' || e.id === 'e-8'),
    }),
    view: 'focus',
    route: focusRoute(),
    size: [960, 600],
  }),
  // The same, with the agent closed in its corner (its orb), as in the app.
  get 'plane-focus-agent'() {
    return { ...FLOW_STAGES['plane-focus'], id: 'plane-focus-agent', agent: true }
  },
}
