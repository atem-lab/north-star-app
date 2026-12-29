// `card-types` "What it is like" (lessons.ts, D-525): as `card-type-plan`, Bundles' pane on Partner in edit, scrolled to what it can
// do; the hand opens `what it is like` and picks a competitor, and the card beside it lists features (shown with set():
// the stage writes nothing). Held there.
import { aim, cursor, set, wait } from '../director'
import { PARTNER } from '../fixtures/kit'
import { inPane, onBundles, scrollTo, toEdit } from '../fixtures/cardTypes'

const LIKE = inPane(`[aria-label="What ${PARTNER.name} is like"]`)
const RIVAL = '[role="listbox"] [role="option"]:nth-of-type(4)'

export default onBundles('card-type-like', [
  ...toEdit(),
  { do: wait(900) },
  { do: scrollTo(LIKE, 'down to what it can do') },
  { do: wait(300) },
  { do: cursor.to(aim(LIKE), 700) },
  { do: wait(250) },
  { do: cursor.press() },
  { do: wait(500) },
  { do: cursor.to(aim(RIVAL, 0.3, 0.5), 600) },
  { do: wait(250) },
  { do: cursor.press() },
  { do: set((ws) => ({ ...ws, cardTypes: (ws.cardTypes ?? []).map((t) => (t.id === PARTNER.id ? { ...t, role: 'rival' as const } : t)) }), 'Partner like a competitor') },
  { do: wait(1600) },
])
