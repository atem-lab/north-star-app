// `card-types` "Make your own" (lessons.ts, D-499; D-538 phase 2 step 5): 01 Lunch in focus, no HUD, a customer on it,
// no type of the workspace's own yet. Bundles as the page on `Made here`: `+ new type` pressed, `Partner` typed and
// kept: the type is there (shown with set(), what `createType` would have made) and its pane opens on it in edit, its
// colour, sign and fields. Held there.
import { cursor, key, run, set, wait } from '../director'
import { PARTNER, PLANE_K, byText, moved, smallPlane, type } from '../fixtures/kit'
import { onBundles } from '../fixtures/cardTypes'
import { MADE_HERE } from '../../bundles/shown'
import { useBundlesAt } from '../../views/workspace/bundles/bundlesAt'

const NEW = byText('[role="dialog"] button', '+ new type')

export default onBundles(
  'card-type-make',
  [
    // The page comes in cell by cell first.
    { at: 1000, do: cursor.to(NEW, 700) },
    { do: wait(250) },
    { do: cursor.press() },
    { do: wait(600) },
    ...type(PARTNER.name, 50),
    { do: wait(400) },
    { do: key('↵') },
    // What the make would have written (the stage writes nothing), then its pane in edit as after a make.
    { do: set((ws) => ({ ...ws, cardTypes: [{ id: PARTNER.id, name: PARTNER.name, tone: PARTNER.tone, fields: [], createdAt: PARTNER.createdAt }] }), 'Partner is made') },
    { do: wait(60) },
    { do: run(() => useBundlesAt.setState({ bundle: MADE_HERE, type: PARTNER.id, editing: true, naming: false }), 'its pane shows it') },
    { do: wait(900) },
  ],
  { fixture: smallPlane([moved('c-office', PLANE_K, 0, 0)]), at: { bundle: MADE_HERE } },
)
