// `card-types` "Make your own" (lessons.ts, D-499): 01 Lunch in focus, no HUD, a customer on it, no type of the
// workspace's own yet. A right-click on empty plane, `types` typed, Enter on `card types…`: the window on the customer;
// `+ new type` in its side list, `Partner` typed and kept: the type is there (shown with set(), what `createType` would
// have made) and the window shows it, its colour, sign and fields. Held there.
import { useCanvasView } from '../../views/workspace/canvas/viewStore'
import { camera, cursor, inFocus, key, run, set, wait, type Scene } from '../director'
import { PARTNER, PLANE_K, byText, focusRoute, moved, smallPlane, toTypesWindow, type } from '../fixtures/kit'
import { stage } from '../fixtures/o10'
import { cardTypeWindow } from '../../views/workspace/cardTypes/cardTypes.parts'

const SPOT = inFocus(420, 200)
const NEW = byText('[role="dialog"] button', '+ new type')

const scene: Scene = {
  id: 'card-type-make',
  fixture: smallPlane([moved('c-office', PLANE_K, 0, 0)]),
  view: 'focus',
  parts: [cardTypeWindow],
  route: focusRoute(),
  // The window's own size: the frame scales it down.
  size: [1280, 800],
  length: 8000,
  poster: 7900,
  cursor: inFocus(420, 330),
  setup: [...stage('card-type-make'), camera.frame({ x: -25, y: -25, w: 525, h: 300 }, 30)],
  steps: [
    ...toTypesWindow(SPOT),
    // The window comes in cell by cell first.
    { do: wait(1000) },
    { do: cursor.to(NEW, 600) },
    { do: wait(250) },
    { do: cursor.press() },
    { do: wait(600) },
    ...type(PARTNER.name, 50),
    { do: wait(400) },
    { do: key('↵') },
    // What the window's make would have written (the stage writes nothing), then the window on it as after a make.
    { do: set((ws) => ({ ...ws, cardTypes: [{ id: PARTNER.id, name: PARTNER.name, tone: PARTNER.tone, fields: [], createdAt: PARTNER.createdAt }] }), 'Partner is made') },
    { do: wait(60) },
    { do: run(() => useCanvasView.setState({ typesOpen: PARTNER.id }), 'the window shows it') },
    { do: wait(700) },
  ],
}
export default scene
