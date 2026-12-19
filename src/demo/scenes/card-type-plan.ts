// `card-types` "Plan them, or plan for them" (lessons.ts, D-523): as `card-type-abilities`, the window on Partner
// scrolled to what it can do; the hand ticks `has a plan`, the card beside it is rated, then `others are for it`
// (shown with set(): the stage writes nothing). Held there.
import { aim, cursor, inFocus, run, set, wait } from '../director'
import { PARTNER, toTypesWindow } from '../fixtures/kit'
import { onTypesWindow } from '../fixtures/cardTypes'
import type { CardTypeDoc } from '../../model/ownTypes'

const SPOT = inFocus(420, 200)
const PLAN = `[role="dialog"] [aria-label="${PARTNER.name} has a plan"]`
const FOR_IT = `[role="dialog"] [aria-label="Other cards are for ${PARTNER.name}s"]`
const partner = (more: Partial<CardTypeDoc>) =>
  set((ws) => ({ ...ws, cardTypes: (ws.cardTypes ?? []).map((t) => (t.id === PARTNER.id ? { ...t, ...more } : t)) }), 'Partner changed')

export default onTypesWindow('card-type-plan', [
  ...toTypesWindow(SPOT),
  { do: wait(900) },
  { do: run(() => document.querySelector(FOR_IT)?.scrollIntoView({ block: 'center', behavior: 'instant' }), 'down to what it can do') },
  { do: wait(300) },
  { do: cursor.to(aim(PLAN), 700) },
  { do: wait(250) },
  { do: cursor.press() },
  { do: partner({ plan: true }) },
  { do: wait(900) },
  { do: cursor.to(aim(FOR_IT), 700) },
  { do: wait(250) },
  { do: cursor.press() },
  { do: partner({ plan: true, role: 'who' }) },
  { do: wait(1200) },
])
