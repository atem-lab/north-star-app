// Test an idea's six (D-499, D-538 phase 4 step 4.1, founder-bundle.md §8): read from their file
// (src/bundles/founder.types.json) as every workspace type is read (ownTypeDef), so nothing about them is the app's
// alone; they look as any type made from data does (D-540). Until step 4.2 their cards keep their values on top, as
// they are stored today (`fixed`, `collection`, `titleKey`, `notesKey`), and until 4.3 they come from the file, not the
// workspace. Made when first asked, never on import (ownTypes.ts reaches the registry through counts.ts).
import type { CardTypeDef } from '../cardTypes'
import { ownTypeDef, type CardTypeDoc } from '../ownTypes'
import six from '../../bundles/founder.types.json'

let made: readonly CardTypeDef[] | null = null
export const founderPack = (): readonly CardTypeDef[] =>
  (made ??= (six.types as unknown as (CardTypeDoc & { key: string })[]).map(({ key, ...d }) => ({
    ...ownTypeDef({ ...d, id: key } as CardTypeDoc),
    fixed: true,
    collection: d.plural ?? key,
    // A competitor was kept titled and noted in `name` and `notes` in its own collection (D-499).
    titleKey: key === 'competitor' ? 'name' : 'title', // kit-ok: the six's old storage, gone in step 4.2
    notesKey: key === 'competitor' ? 'notes' : 'body',
  })))
