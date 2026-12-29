// `card-types` "How they link" (lessons.ts, D-517; D-538 phase 2 step 5): 01 Lunch in focus, no HUD; the workspace's
// Partner, linked to nothing. Bundles as the page on its map: `edit links` pressed, the map of every type here, and
// Partner is dragged to the idea: a line with its word, what it says under the map (shown with set(), what the map's
// change would have written: the stage writes nothing). Held there.
import { aim, cursor, set, wait } from '../director'
import { PARTNER, byText } from '../fixtures/kit'
import { onBundles } from '../fixtures/cardTypes'

const ON_MAP = (type: string) => aim(`[data-type-map] [data-type="${type}"]`)

export default onBundles(
  'card-type-map',
  [
    // The page comes in cell by cell first.
    { at: 900, do: cursor.to(byText('[role="dialog"] button', 'edit links'), 600) },
    { do: wait(200) },
    { do: cursor.press() },
    { do: wait(700) },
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
  { at: { bundle: null }, links: true },
)
