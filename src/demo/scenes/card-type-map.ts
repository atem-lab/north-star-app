// `card-types` "How they link" (lessons.ts, D-517): 01 Lunch in focus, no HUD; the workspace's Partner, linked to nothing.
// A right-click on empty plane, `types` typed, Enter: the window; `how they link` in its side list, and on the map
// Partner is dragged to the idea: a line with its word, what it says under the map (shown with set(), what the map's
// change would have written: the stage writes nothing). Held there.
import { aim, cursor, inFocus, set, wait } from '../director'
import { PARTNER, byText, toTypesWindow } from '../fixtures/kit'
import { onTypesWindow } from '../fixtures/cardTypes'

const ON_MAP = (type: string) => aim(`[data-type-map] [data-type="${type}"]`)

export default onTypesWindow('card-type-map', [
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
])
