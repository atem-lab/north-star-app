// `card-types` "Kinds of card" (lessons.ts, D-499; D-538 phase 2 step 5, the `card types…` row gone): 01 Lunch in focus,
// no HUD. A right-click on empty plane: the real menu; its last row, `more types…`: Bundles opens beside the canvas, and
// `Test an idea` pressed there shows its six types. Held there.
import { camera, cursor, inFocus, key, onStage, wait, type Scene, type Step } from '../director'
import { bundlesPlace } from '../../views/workspace/bundles/bundles.parts'
import { bare, base, byText, focusRoute, moved, piece, rightClick, type } from '../fixtures/kit'
import { P } from '../fixtures/pazar'

const lunch = piece(P.lunch, { kind: 'plane', x: 0, y: 0, w: 1000, h: 600, name: '01 Lunch' })
const AT_CLICK = inFocus(40, 30)
// A plane's menu, its row of these words taken (`more types…` in kind-more.ts) and held; `then`, what follows.
export const lastRowScene = (id: string, words: string, then: Step[] = []): Scene => ({
  id,
  fixture: { ...base, pieces: [lunch], cards: [moved('c-office', P.lunch, 275, 0)], edges: [], tasks: [] },
  view: 'focus',
  route: focusRoute(P.lunch),
  parts: [bundlesPlace],
  // Bundles' room: the frame scales it down.
  size: [1280, 800],
  length: 5600,
  poster: 5500,
  cursor: onStage(1120, 660),
  setup: [bare(id), camera.frame({ x: -25, y: -25, w: 525, h: 300 }, 30)],
  steps: [
    { at: 300, do: cursor.to(AT_CLICK, 800) },
    { do: wait(250) },
    { do: rightClick(AT_CLICK) },
    // Its row is the menu's last, scrolled into sight only late: its words typed into the menu's find bring it up lit,
    // and Enter takes it.
    { do: wait(500) },
    ...type(words, 60),
    { do: wait(500) },
    { do: key('↵') },
    { do: wait(1400) },
    ...then,
  ],
})
export default {
  ...lastRowScene('kind-types', 'more types', [
    { do: cursor.to(byText('button, [role="button"]', 'Test an idea'), 700) },
    { do: wait(250) },
    { do: cursor.press() },
    { do: wait(1400) },
  ]),
  length: 8000,
  poster: 7900,
}
