// `card-types` "Taking things away" (lessons.ts, D-499): 01 Lunch in focus, no HUD; the workspace's Partner and one
// card of it, Corner kiosk, its stage `talking`. A right-click on empty plane, `types` typed, Enter: the window on
// Partner; the hand goes to its stage field's delete: a card holds a value in it, so it asks first. Held on the
// question: nothing is deleted.
import { aim, camera, cursor, inFocus, wait, type Scene } from '../director'
import { PARTNER, focusRoute, kiosk, toTypesWindow, withPartner } from '../fixtures/kit'
import { stage } from '../fixtures/o10'
import { cardTypeWindow } from '../../views/workspace/cardTypes/cardTypes.parts'

const SPOT = inFocus(420, 200)
const DROP = `[role="dialog"] [aria-label="Delete ${PARTNER.fields![0].label}"]`
const fixture = withPartner()

const scene: Scene = {
  id: 'card-type-delete',
  fixture: { ...fixture, cards: [...fixture.cards, kiosk('Corner kiosk')] },
  view: 'focus',
  parts: [cardTypeWindow],
  route: focusRoute(),
  size: [1280, 800],
  length: 8000,
  poster: 7900,
  cursor: inFocus(420, 330),
  setup: [...stage('card-type-delete'), camera.frame({ x: -25, y: -25, w: 525, h: 300 }, 30)],
  steps: [
    ...toTypesWindow(SPOT),
    // The window comes in cell by cell first.
    { do: wait(1000) },
    { do: cursor.to(aim(DROP), 900) },
    { do: wait(300) },
    { do: cursor.press() },
    { do: wait(1800) },
  ],
}
export default scene
