// `card-types` "Plan and test them" (lessons.ts, D-523, D-525): as `card-type-abilities`, the window on Partner
// scrolled to what it can do; the hand ticks `has a plan`, the card beside it is rated, then `can be tested`
// (shown with set(): the stage writes nothing). Held there.
import { aim, cursor, inFocus, run, set, wait } from '../director'
import { PARTNER, toTypesWindow } from '../fixtures/kit'
import { onTypesWindow } from '../fixtures/cardTypes'
import type { CardTypeDoc } from '../../model/ownTypes'

const SPOT = inFocus(420, 200)
const PLAN = `[role="dialog"] [aria-label="${PARTNER.name} has a plan"]`
const TESTED = `[role="dialog"] [aria-label="${PARTNER.name} can be tested"]`
const partner = (more: Partial<CardTypeDoc>) =>
  set((ws) => ({ ...ws, cardTypes: (ws.cardTypes ?? []).map((t) => (t.id === PARTNER.id ? { ...t, ...more } : t)) }), 'Partner changed')

export default onTypesWindow('card-type-plan', [
  ...toTypesWindow(SPOT),
  { do: wait(900) },
  { do: run(() => document.querySelector(TESTED)?.scrollIntoView({ block: 'center', behavior: 'instant' }), 'down to what it can do') },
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
  { do: wait(1200) },
])
