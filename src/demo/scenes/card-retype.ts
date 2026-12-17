// `card-panel` "Another type" (lessons.ts, D-499 step 3.5): 01 Lunch in focus, no HUD, a problem with its customer above
// and the idea that solves it below. The hand clicks the problem, then `change type` in its panel: the window asks
// first; the hand picks `idea` and the window says what carries over, what goes into its notes and where its evidence
// goes. It stops there: nothing is changed.
import { aim, cursor, inFocus, wait, type Scene } from '../director'
import { PLANE_K, base, focusRoute, moved, smallPlane } from '../fixtures/kit'
import { stage, view } from '../fixtures/o10'

const CARD = '[data-target="card:r-greasy"]'

// A button by its word: the panel's action and the window's types have no selector of their own.
const button = (word: string) =>
  Object.assign(
    () => {
      const el = [...document.querySelectorAll('button')].reverse().find((b) => b.textContent?.trim().toLowerCase() === word)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    },
    { selector: undefined },
  )

const scene: Scene = {
  id: 'card-retype',
  fixture: smallPlane([moved('c-office', PLANE_K, 0, 0), moved('r-greasy', PLANE_K, 0, 150, { tags: ['price'] }), moved('i-preorder', PLANE_K, 0, 300)], {
    edges: base.edges.filter((e) => e.id === 'e-1' || e.id === 'e-8'),
  }),
  view: 'focus',
  route: focusRoute(),
  size: [640, 400],
  length: 7200,
  poster: 6300,
  cursor: inFocus(330, 380),
  setup: [...stage('card-retype'), view(0.78, 16, 22)],
  steps: [
    { at: 300, do: cursor.to(aim(CARD, 0.5, 0.55), 800) },
    { do: wait(250) },
    { do: cursor.press() },
    { do: wait(900) },
    { do: cursor.to(button('change type'), 800) },
    { do: wait(250) },
    { do: cursor.press() },
    { do: wait(900) },
    { do: cursor.to(button('idea'), 700) },
    { do: wait(250) },
    { do: cursor.press() },
    { do: wait(1200) },
  ],
}
export default scene
