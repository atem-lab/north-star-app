// `card-types` "What it can do" (lessons.ts, D-499 phase 4): 01 Lunch in focus, no HUD; the workspace's Partner, no
// card of it. Bundles as the page on Partner's pane (D-538 phase 2 step 5): `edit`, scrolled down to what it can do;
// the hand ticks `holds cards`, then `a list inside` (shown with set(), what the change would have written: the stage
// writes nothing), and the list's own rows come under it, called `product`. Held there.
import { aim, cursor, set, wait } from '../director'
import { PARTNER } from '../fixtures/kit'
import { inPane, onBundles, scrollTo, toEdit } from '../fixtures/cardTypes'
import type { CardTypeDoc } from '../../model/ownTypes'

const HOLDS = inPane(`[aria-label="${PARTNER.name} holds cards"]`)
const LIST = inPane(`[aria-label="${PARTNER.name} has a list inside"]`)
// Partner as the pane's change leaves it.
const partner = (more: Partial<CardTypeDoc>) =>
  set((ws) => ({ ...ws, cardTypes: (ws.cardTypes ?? []).map((t) => (t.id === PARTNER.id ? { ...t, ...more } : t)) }), 'Partner changed')

export default onBundles('card-type-abilities', [
  ...toEdit(),
  // Its body scrolled to `what it can do`, as a person's wheel would.
  { do: wait(900) },
  { do: scrollTo(HOLDS, 'down to what it can do') },
  { do: wait(300) },
  { do: cursor.to(aim(HOLDS), 700) },
  { do: wait(250) },
  { do: cursor.press() },
  { do: partner({ holds: true }) },
  { do: wait(600) },
  { do: scrollTo(LIST, 'down to a list inside') },
  { do: wait(200) },
  { do: cursor.to(aim(LIST), 700) },
  { do: wait(250) },
  { do: cursor.press() },
  { do: partner({ holds: true, list: { one: 'Product', fields: [{ key: 'price', label: 'Price', kind: 'number' }] } }) },
  { do: wait(1200) },
])
