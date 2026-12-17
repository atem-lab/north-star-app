// `own-card-made` (lessons.ts, D-499): 01 Lunch in focus, no HUD, a customer on it; the workspace has a type of its
// own, Partner (fixtures/kit.ts). A right-click on empty plane: the real menu with Partner beside the pack's types; a
// click on it: a Partner appears under the customer with its panel open, its stage and what they bring there; a name
// typed, Enter keeps it. Held there: the card with its stage on its face.
import { aim, cursor, inFocus, wait, type Scene } from '../director'
import { PARTNER, focusRoute, kiosk, madeAndNamed, rightClick, withPartner } from '../fixtures/kit'
import { stage, view } from '../fixtures/o10'

const SPOT = inFocus(90, 215)
const ROW = `[role="menu"] [data-key="${PARTNER.id}"]`

const scene: Scene = {
  id: 'own-card-made',
  fixture: withPartner(),
  view: 'focus',
  route: focusRoute(),
  size: [640, 400],
  length: 7200,
  poster: 7100,
  cursor: inFocus(420, 330),
  setup: [...stage('own-card-made'), view(0.9, 24, 40)],
  steps: [
    { at: 300, do: cursor.to(SPOT, 800) },
    { do: wait(350) },
    { do: rightClick(SPOT) },
    { do: wait(800) },
    { do: cursor.to(aim(ROW, 0.3, 0.5), 700) },
    { do: wait(300) },
    { do: cursor.press() },
    ...madeAndNamed(kiosk(''), 'Corner kiosk', 'a partner appears'),
    { do: wait(1200) },
  ],
}
export default scene
