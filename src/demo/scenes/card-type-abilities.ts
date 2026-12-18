// `card-types` "What it can do" (lessons.ts, D-499 phase 4): 01 Lunch in focus, no HUD; the workspace's Partner, no
// card of it. A right-click on empty plane, `types` typed, Enter: the window on Partner, scrolled down to what it can
// do; the hand ticks `holds cards`,
// then `a list inside` (shown with set(), what the window's change would have written: the stage writes nothing), and
// the list's own rows come under it, called `product`. Held there.
import { aim, camera, cursor, inFocus, run, set, wait, type Scene } from '../director'
import { PARTNER, focusRoute, toTypesWindow, withPartner } from '../fixtures/kit'
import { stage } from '../fixtures/o10'
import { cardTypeWindow } from '../../views/workspace/cardTypes/cardTypes.parts'
import type { CardTypeDoc } from '../../model/ownTypes'

const SPOT = inFocus(420, 200)
const HOLDS = `[role="dialog"] [aria-label="${PARTNER.name} holds cards"]`
const LIST = `[role="dialog"] [aria-label="${PARTNER.name} has a list inside"]`
// Partner as the window's change leaves it.
const partner = (more: Partial<CardTypeDoc>) =>
  set((ws) => ({ ...ws, cardTypes: (ws.cardTypes ?? []).map((t) => (t.id === PARTNER.id ? { ...t, ...more } : t)) }), 'Partner changed')

const scene: Scene = {
  id: 'card-type-abilities',
  fixture: withPartner(),
  view: 'focus',
  parts: [cardTypeWindow],
  route: focusRoute(),
  size: [1280, 800],
  length: 8000,
  poster: 7900,
  cursor: inFocus(420, 330),
  setup: [...stage('card-type-abilities'), camera.frame({ x: -25, y: -25, w: 525, h: 300 }, 30)],
  steps: [
    ...toTypesWindow(SPOT),
    // The window comes in cell by cell first; then its body is scrolled to `what it can do`, as a person's wheel would.
    { do: wait(900) },
    { do: run(() => document.querySelector(LIST)?.scrollIntoView({ block: 'center', behavior: 'instant' }), 'down to what it can do') },
    { do: wait(300) },
    { do: cursor.to(aim(HOLDS), 700) },
    { do: wait(250) },
    { do: cursor.press() },
    { do: partner({ holds: true }) },
    { do: wait(600) },
    { do: cursor.to(aim(LIST), 700) },
    { do: wait(250) },
    { do: cursor.press() },
    { do: partner({ holds: true, list: { one: 'Product', fields: [{ key: 'price', label: 'Price', kind: 'number' }] } }) },
    { do: wait(1200) },
  ],
}
export default scene
