// `piece-made` "Done when you're done" (lessons.ts, D-349, D-500): a plane on the canvas in edit mode, its spine black
// with `done` first, no HUD. The hand goes to `done` and presses it (the real spine's press): edit mode ends, the
// spine takes its colour back, the line and handles inside the edge go, the tools with them as the hand moves off.
import { setEditing } from '../../views/workspace/canvas/viewStore'
import { aim, camera, cursor, onStage, run, wait, type Scene } from '../director'
import { CLEAR, PLANE_E, bare, base, planeE, planeECards, planeEEdges } from '../fixtures/kit'

const DONE = `[data-target="plane:${PLANE_E}"] button[aria-label="done"]`

const scene: Scene = {
  id: 'edit-done',
  fixture: { ...base, pieces: [...base.pieces, planeE()], cards: [...base.cards, ...planeECards], edges: [...base.edges, ...planeEEdges] },
  view: 'canvas',
  size: [640, 400],
  length: 4000,
  poster: 3900,
  cursor: onStage(560, 380),
  setup: [bare('edit-done'), camera.set(CLEAR.x + 250, CLEAR.y + 175, 0.9), run(() => setEditing(PLANE_E, true), 'in edit mode')],
  steps: [
    { at: 400, do: cursor.to(aim(DONE, 0.5, 0.5), 1000) },
    { do: wait(400) },
    { do: cursor.press() },
    { do: wait(700) },
    { do: cursor.to(onStage(600, 120), 900) },
    { do: wait(400) },
  ],
}
export default scene
