// `card-types` "How they link" (lessons.ts, D-517): 01 Lunch in focus, no HUD; the workspace's Partner, linked to nothing.
// A right-click on empty plane, `types` typed, Enter: the window; `how they link` in its side list, and on the map
// Partner is dragged to the idea: a line with its word, what it says under the map (shown with set(), what the map's
// change would have written: the stage writes nothing). Held there.
import { aim, camera, cursor, inFocus, set, wait, type Scene } from '../director'
import { PARTNER, byText, focusRoute, toTypesWindow, withPartner } from '../fixtures/kit'
import { stage } from '../fixtures/o10'
import { cardTypeWindow } from '../../views/workspace/cardTypes/cardTypes.parts'

const ON_MAP = (type: string) => aim(`[data-type-map] [data-type="${type}"]`)

const scene: Scene = {
  id: 'card-type-map',
  fixture: withPartner(),
  view: 'focus',
  parts: [cardTypeWindow],
  route: focusRoute(),
  size: [1280, 800],
  length: 8000,
  poster: 7900,
  cursor: inFocus(420, 330),
  setup: [...stage('card-type-map'), camera.frame({ x: -25, y: -25, w: 525, h: 300 }, 30)],
  steps: [
    ...toTypesWindow(inFocus(420, 200)),
    // The window comes in cell by cell first.
    { do: wait(900) },
    { do: cursor.to(byText('[role="dialog"] button', 'how they link'), 600) },
    { do: wait(200) },
    { do: cursor.press() },
    { do: wait(500) },
    { do: cursor.to(ON_MAP(PARTNER.id), 600) },
    { do: wait(200) },
    {
      do: cursor.drag(
        ON_MAP(PARTNER.id),
        ON_MAP('idea'),
        1200,
        set((ws) => ({ ...ws, cardTypes: (ws.cardTypes ?? []).map((t) => (t.id === PARTNER.id ? { ...t, links: [{ to: 'idea', kind: 'relates' }] } : t)) }), 'Partner is linked to the idea'),
      ),
    },
    { do: wait(900) },
  ],
}
export default scene
