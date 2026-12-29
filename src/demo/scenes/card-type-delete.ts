// `card-types` "Taking things away" (lessons.ts, D-499): 01 Lunch in focus, no HUD; the workspace's Partner and one
// card of it, Corner kiosk, its stage `talking`. Bundles as the page on Partner's pane (D-538 phase 2 step 5): `edit`,
// then the hand goes to its stage field's delete: a card holds a value in it, so it asks first. Held on the question:
// nothing is deleted.
import { aim, cursor, wait } from '../director'
import { PARTNER, kiosk, withPartner } from '../fixtures/kit'
import { inPane, onBundles, scrollTo, toEdit } from '../fixtures/cardTypes'

const DROP = inPane(`[aria-label="Delete ${PARTNER.fields![0].label}"]`)
const fixture = withPartner()

export default onBundles(
  'card-type-delete',
  [
    ...toEdit(),
    { do: scrollTo(DROP, 'down to its fields') },
    { do: wait(300) },
    { do: cursor.to(aim(DROP), 900) },
    { do: wait(300) },
    { do: cursor.press() },
    { do: wait(1800) },
  ],
  { fixture: { ...fixture, cards: [...fixture.cards, kiosk('Corner kiosk')] } },
)
