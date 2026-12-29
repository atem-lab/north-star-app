// `card-types` "Where they are, what they count" (lessons.ts, D-536): Bundles' pane on Partner (D-538 phase 2 step 5), `edit`; the hand ticks `its stage`
// under its stage field, then, further down, adds a count, and the card beside it says it (shown with set(): the
// stage writes nothing). Held there.
import { aim, cursor, set, wait } from '../director'
import { PARTNER } from '../fixtures/kit'
import { inPane, onBundles, scrollTo, toEdit } from '../fixtures/cardTypes'
import type { CardTypeDoc } from '../../model/ownTypes'

const STAGE = inPane(`[aria-label="stage is where ${PARTNER.name.toLowerCase()}s are"]`)
const ADD = inPane('[data-count-add]')
const partner = (more: Partial<CardTypeDoc>) =>
  set((ws) => ({ ...ws, cardTypes: (ws.cardTypes ?? []).map((t) => (t.id === PARTNER.id ? { ...t, ...more } : t)) }), 'Partner changed')

export default onBundles('card-type-count', [
  ...toEdit(),
  { do: wait(600) },
  { do: scrollTo(STAGE, 'down to its stage field') },
  { do: wait(300) },
  { do: cursor.to(aim(STAGE), 700) },
  { do: wait(250) },
  { do: cursor.press() },
  { do: partner({ stage: { key: 'stage' } }) },
  { do: wait(700) },
  { do: scrollTo(ADD, 'down to what it counts') },
  { do: wait(300) },
  { do: cursor.to(aim(ADD), 700) },
  { do: wait(250) },
  { do: cursor.press() },
  { do: partner({ stage: { key: 'stage' }, counts: [{ what: 'count', over: 'linked', of: 'customer', words: 'customers' }] }) },
  { do: wait(900) },
])
