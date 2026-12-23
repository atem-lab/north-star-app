// `card-types` "Where they are, what they count" (lessons.ts, D-536): the window on Partner; the hand ticks `its stage`
// under its stage field, then, further down, adds a count, and the card beside it says it (shown with set(): the
// stage writes nothing). Held there.
import { aim, cursor, inFocus, run, set, wait } from '../director'
import { PARTNER, toTypesWindow } from '../fixtures/kit'
import { onTypesWindow } from '../fixtures/cardTypes'
import type { CardTypeDoc } from '../../model/ownTypes'

const SPOT = inFocus(420, 200)
const STAGE = `[role="dialog"] [aria-label="stage is where ${PARTNER.name.toLowerCase()}s are"]`
const ADD = '[role="dialog"] [data-count-add]'
const partner = (more: Partial<CardTypeDoc>) =>
  set((ws) => ({ ...ws, cardTypes: (ws.cardTypes ?? []).map((t) => (t.id === PARTNER.id ? { ...t, ...more } : t)) }), 'Partner changed')

export default onTypesWindow('card-type-count', [
  ...toTypesWindow(SPOT),
  { do: wait(600) },
  { do: run(() => document.querySelector(STAGE)?.scrollIntoView({ block: 'center', behavior: 'instant' }), 'down to its stage field') },
  { do: wait(300) },
  { do: cursor.to(aim(STAGE), 700) },
  { do: wait(250) },
  { do: cursor.press() },
  { do: partner({ stage: { key: 'stage' } }) },
  { do: wait(700) },
  { do: run(() => document.querySelector(ADD)?.scrollIntoView({ block: 'center', behavior: 'instant' }), 'down to what it counts') },
  { do: wait(300) },
  { do: cursor.to(aim(ADD), 700) },
  { do: wait(250) },
  { do: cursor.press() },
  { do: partner({ stage: { key: 'stage' }, counts: [{ what: 'count', over: 'linked', of: 'customer', words: 'customers' }] }) },
  { do: wait(900) },
])
