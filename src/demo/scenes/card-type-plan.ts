// `card-types` "Plan and test them" (lessons.ts, D-523, D-525): as `card-type-abilities`, Bundles' pane on Partner
// in edit, scrolled to what it can do; the hand ticks `has a plan`, the card beside it is rated, then `can be tested`
// (shown with set(): the stage writes nothing). Held there.
import { aim, cursor, set, wait } from '../director'
import { PARTNER } from '../fixtures/kit'
import { inPane, onBundles, scrollTo, toEdit } from '../fixtures/cardTypes'
import type { CardTypeDoc } from '../../model/ownTypes'

const PLAN = inPane(`[aria-label="${PARTNER.name} has a plan"]`)
const TESTED = inPane(`[aria-label="${PARTNER.name} can be tested"]`)
const partner = (more: Partial<CardTypeDoc>) =>
  set((ws) => ({ ...ws, cardTypes: (ws.cardTypes ?? []).map((t) => (t.id === PARTNER.id ? { ...t, ...more } : t)) }), 'Partner changed')

export default onBundles('card-type-plan', [
  ...toEdit(),
  { do: wait(900) },
  { do: scrollTo(TESTED, 'down to what it can do') },
  { do: wait(300) },
  { do: cursor.to(aim(PLAN), 700) },
  { do: wait(250) },
  { do: cursor.press() },
  { do: partner({ plan: true }) },
  { do: wait(900) },
  { do: cursor.to(aim(TESTED), 700) },
  { do: wait(250) },
  { do: cursor.press() },
  { do: partner({ plan: true, tested: true }) },
  { do: wait(1100) },
])
