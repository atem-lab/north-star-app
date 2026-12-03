// Where `npm run check:flows` starts (scripts/check-flows.mjs, tests/flows/): a made-up workspace and the part of the app it
// shows, as a lesson's scene is, but with no steps: the check presses real keys and clicks, and moves the clock itself.
// Opened as `demo.html#flow=<id>`. Kept apart from the lessons' scenes (sceneList.ts): a lesson changing its demo never
// moves a flow's ground.
import { inFocus, type Scene } from './director'
import { PLANE_F, PLANE_K, base, focusRoute, lensFixture, moved, smallPlane, text, twoCanvases } from './fixtures/kit'
import { P } from './fixtures/pazar'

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
  // 01 Lunch (1000 wide) in focus with a card at its left and one at its right edge, where a card's panel would cover it
  // unless the view makes room (flows.md 2.4).
  'plane-edge': stage({
    id: 'plane-edge',
    fixture: smallPlane([moved('c-office', PLANE_K, 0, 0), moved('r-greasy', PLANE_K, 800, 250)]),
    view: 'focus',
    route: focusRoute(),
    size: [960, 600],
  }),
  // The same, with the agent closed in its corner (its orb), as in the app.
  get 'plane-focus-agent'() {
    return { ...FLOW_STAGES['plane-focus'], id: 'plane-focus-agent', agent: true }
  },
  // 01 Lunch in focus with a paragraph on the plane, right of the cards: a text to select.
  'plane-focus-label': stage({
    id: 'plane-focus-label',
    fixture: smallPlane([moved('c-office', PLANE_K, 0, 0), moved('r-greasy', PLANE_K, 0, 150)], {
      labels: [text({ id: 'l-note', pieceId: PLANE_K, size: 'note', text: 'Ask the canteen what sells before noon.', scale: 'medium', w: 300, x: 450, y: 50 })],
    }),
    view: 'focus',
    route: focusRoute(),
    size: [960, 600],
  }),
  // Pazar's features table in focus, its setup shut.
  'table-focus': stage({ id: 'table-focus', fixture: base, view: 'focus', route: focusRoute(P.table), size: [960, 600] }),
  // 02 Product in focus with its features table stuck to it: `linked · 1` in its dock, the table's `⇆` there.
  'plane-beside': stage({ id: 'plane-beside', fixture: lensFixture(true), view: 'focus', route: focusRoute(PLANE_F), size: [960, 600] }),
  // 07 Research, the documents list, in focus.
  'docs-focus': stage({ id: 'docs-focus', fixture: base, view: 'focus', route: focusRoute(P.docs), size: [960, 600] }),
  // The whole of Pazar on the canvas.
  canvas: stage({ id: 'canvas', fixture: base, view: 'canvas', size: [960, 600] }),
  // Pazar on two canvases: Main (the planes, the matrix, the table) and Launch week (the deck, its days, the research).
  'two-canvases': stage({
    id: 'two-canvases',
    fixture: twoCanvases(),
    view: 'canvas',
    size: [960, 600],
  }),
}
