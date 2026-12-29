// The kind guide's `card types…` row, in a plane (lessons.ts `kind-guide`, D-499 step 3.1): 01 Lunch in focus, no HUD.
// A right-click on empty plane: the real menu; a click on its last row, `card types…`: the card types
// window opens on a customer (the workspace has none of its own), the pack's six on its paper, the card as it shows on the right. Held there.
import { aim, camera, cursor, inFocus, onStage, wait, type Scene } from '../director'
import { bare, base, focusRoute, moved, piece, rightClick } from '../fixtures/kit'
import { P } from '../fixtures/pazar'

const lunch = piece(P.lunch, { kind: 'plane', x: 0, y: 0, w: 1000, h: 600, name: '01 Lunch' })
const AT_CLICK = inFocus(40, 30)
// A plane's menu, one of its last rows pressed (`card types…` here, `more types…` in kind-more.ts) and held.
export const lastRowScene = (id: string, key: string): Scene => ({
  id,
  fixture: { ...base, pieces: [lunch], cards: [moved('c-office', P.lunch, 275, 0)], edges: [], tasks: [] },
  view: 'focus',
  route: focusRoute(P.lunch),
  // The window's own size: the frame scales it down.
  size: [1280, 800],
  length: 5600,
  poster: 5500,
  cursor: onStage(1120, 660),
  setup: [bare(id), camera.frame({ x: -25, y: -25, w: 525, h: 300 }, 30)],
  steps: [
    { at: 300, do: cursor.to(AT_CLICK, 800) },
    { do: wait(250) },
    { do: rightClick(AT_CLICK) },
    // Its row is the menu's last, in sight: no typing.
    { do: wait(700) },
    { do: cursor.to(aim(`[role="menu"] [data-key="${key}"]`, 0.3, 0.5), 800) },
    { do: wait(300) },
    { do: cursor.press() },
    { do: wait(1400) },
  ],
})
export default lastRowScene('kind-types', 'types')
