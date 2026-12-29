// `card-types` "Back to its bundle" (lessons.ts, D-538 phase 2 step 5): 01 Lunch in focus, no HUD; the workspace sells
// (Sell's three, recorded), its Deal renamed Order here. Bundles as the page on it: `Changed in this workspace.`; the
// hand presses `back to Sell's` and it reads as Sell has it again (shown with set(), what putting it back would have
// written: the stage writes nothing). Held there.
import { cursor, set, wait } from '../director'
import { PLANE_K, byText, moved, smallPlane } from '../fixtures/kit'
import { onBundles } from '../fixtures/cardTypes'
import { PEOPLE } from '../fixtures/pazar'
import { PACK_TYPES } from '../../model/packs/more'
import type { CardTypeDoc } from '../../model/ownTypes'

const plane = smallPlane([moved('c-office', PLANE_K, 0, 0)])
const AT = plane.workspace.createdAt ?? 0
const sales: CardTypeDoc[] = PACK_TYPES.sales.map((t, i) => ({ ...t, createdAt: AT + i }))
const fixture = {
  ...plane,
  workspace: { ...plane.workspace, uses: ['idea', 'sell'] },
  cardTypes: sales.map((t) => (t.id === 'ct-deal' ? { ...t, name: 'Order' } : t)),
  bundles: [{ id: 'sales', version: '1.0', owner: 'northstar', ids: { account: 'ct-account', deal: 'ct-deal', objection: 'ct-objection' }, at: AT, by: PEOPLE.you.uid }],
} as typeof plane

export default onBundles(
  'card-type-bring',
  [
    // The page comes in cell by cell first.
    { at: 1100, do: cursor.to(byText('[data-type-pane="ct-deal"] button', 'back to'), 800) },
    { do: wait(300) },
    { do: cursor.press() },
    { do: set((ws) => ({ ...ws, cardTypes: (ws.cardTypes ?? []).map((t) => (t.id === 'ct-deal' ? { ...t, name: 'Deal' } : t)) }), 'Deal as Sell has it') },
    { do: wait(1600) },
  ],
  { fixture, at: { bundle: 'sales', type: 'ct-deal' } },
)
