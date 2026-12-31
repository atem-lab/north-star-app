// The fixtures write Test an idea's six as their own collections held them before D-499's move (`customers/`…), which
// reads well in a test; the app keeps every card in `cards` (D-538 phase 4 step 4.5). `kept` turns a fixture's docs
// into what Firestore holds, through the move's converter (cardMove.ts' toCardsDoc, what a v1 import uses).
import { toCardsDoc } from '../../../src/model/cardMove'
import { WS_COLLECTIONS, type Docs, type RawDoc } from '../../../src/model/fromDocs'
import type { AnyType } from '../../../src/model/cards'

export const SIX_COLLECTIONS: Record<string, AnyType> = { customers: 'customer', problems: 'problem', competitors: 'competitor', ideas: 'idea', features: 'feature', packages: 'package' }
export type SixCollection = 'customers' | 'problems' | 'competitors' | 'ideas' | 'features' | 'packages'
export type FixtureDocs = Docs & Record<SixCollection, RawDoc[]>
// Every collection a fixture writes: the six's first, as they were, then the workspace's.
export const FIXTURE_COLLECTIONS = [...(Object.keys(SIX_COLLECTIONS) as SixCollection[]), ...WS_COLLECTIONS]

// A fixture's docs as kept: the six's cards in `cards` (after any there), sorted by id as Firestore lists them.
export function kept(d: Docs | FixtureDocs): Docs {
  const out = Object.fromEntries(WS_COLLECTIONS.map((c) => [c, d[c] ?? []])) as Docs
  const six = Object.entries(SIX_COLLECTIONS).flatMap(([c, type]) => ((d as Record<string, RawDoc[]>)[c] ?? []).map(({ id, ...doc }) => ({ ...toCardsDoc(type, doc), id }) as RawDoc))
  if (six.length) out.cards = [...out.cards, ...six].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  return out
}
