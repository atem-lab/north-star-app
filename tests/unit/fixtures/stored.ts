// A workspace's documents as Firestore keeps them since D-499's move (card-types.md step 2.8): the six's cards in `cards`
// and a competitor's features in `items`, through the move's own converters (model/cardMove.ts); everything else where
// it was. The ops build their writes in the six's names and the door turns them (ops/firestore.ts), so a fake Firestore
// seeded with these is what the app reads and writes.
import { toCardsDoc, toItemDoc, COMPETITOR_FEATURES, ITEMS } from '../../../src/model/cardMove'
import { TYPE_OF_COLLECTION, WS_COLLECTIONS } from '../../../src/model/fromDocs'
import { OWN_CARDS } from '../../../src/model/ownTypes'

type Raw = Record<string, unknown>

export function stored(docs: Readonly<Record<string, readonly Raw[]>>): [coll: string, id: string, doc: Raw][] {
  const out: [string, string, Raw][] = []
  for (const c of WS_COLLECTIONS)
    for (const { id, ...d } of docs[c] ?? []) {
      const type = Object.hasOwn(TYPE_OF_COLLECTION, c) ? TYPE_OF_COLLECTION[c] : undefined
      if (type) out.push([OWN_CARDS, id as string, toCardsDoc(type, d)])
      else if (c === COMPETITOR_FEATURES) out.push([ITEMS, id as string, toItemDoc(d)])
      else out.push([c, id as string, d])
    }
  return out
}
