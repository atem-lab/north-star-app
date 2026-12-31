// Phase 2's move (D-499, docs/specs/card-types.md §5.2, step 2.1): one of the Founder pack's cards as kept today, in
// its type's own collection (`customers/`, `competitors/`…), turned into the one `cards` collection's shape the
// workspace's own types already use (D-502), and back. Read from the type, never its name: the title from its
// `titleKey`, the notes from its `notesKey` into `body`, its own fields into `values` by key; what every card has stays
// top-level. A list kept on the card (a feature's criteria) stays top-level under its key; a list kept apart (a
// competitor's features) is `items` (step 2.5, below). The id is the same both ways, so links, places, threads, tasks
// and evidence keep pointing at the card.
// Pure: no Firebase. The door's writes (ops/firestore.ts) and import's v2 converter (step 2.6) use it; the move script
// that used it once (step 2.7) is in git history (card-types.md step 2.8).
import { typeDef, typesInOrder } from './cardTypes'
import { cardDoc, type AnyType, type Card, type CardDoc } from './cards'
import { isOwnTypeId } from './ownTypes'

// A doc as stored, without its id.
export type StoredCard = Record<string, unknown>

// What every card has, top-level in both shapes (firestore.rules' `cardKeys`, less the title and notes, which each
// type names; `memberIds` for a type that holds cards).
// A tested card's status is one of its fields, in `values` (D-538 phase 4 step 4.2); one kept on top before is read
// still, until step 5 moves it.
const EVERY = ['pieceId', 'x', 'y', 'tags', 'folded', 'memberIds', 'w', 'h', 'stageAt', 'createdAt', 'updatedAt'] as const

const given = (v: unknown) => v !== undefined

// One of the six's docs, from its own collection, as a `cards` doc.
export function toCardsDoc(type: AnyType, d: StoredCard): StoredCard {
  const t = typeDef(type)
  const own = t.fields.filter((f) => given(d[f.key]))
  const lists = t.lists.filter((l) => given(d[l.key]))
  return {
    type,
    ...Object.fromEntries(EVERY.filter((k) => given(d[k])).map((k) => [k, d[k]])),
    title: d[t.titleKey] ?? '',
    ...(given(d[t.notesKey]) && { body: d[t.notesKey] }),
    ...(own.length > 0 && { values: Object.fromEntries(own.map((f) => [f.key, d[f.key]])) }),
    ...Object.fromEntries(lists.map((l) => [l.key, d[l.key]])),
  }
}

// A `cards` doc of one of the six, back in its own collection's shape: what the old rules take, and only that.
export function fromCardsDoc(d: StoredCard): { type: AnyType; doc: StoredCard } {
  const type = d.type as AnyType
  const t = typeDef(type)
  const values = (d.values ?? {}) as Record<string, unknown>
  return {
    type,
    doc: {
      ...Object.fromEntries(EVERY.filter((k) => given(d[k])).map((k) => [k, d[k]])),
      [t.titleKey]: d.title ?? '',
      ...(given(d.body) && { [t.notesKey]: d.body }),
      ...(given(d.validation) && { validation: d.validation }),
      ...Object.fromEntries(t.fields.filter((f) => given(values[f.key])).map((f) => [f.key, values[f.key]])),
      ...Object.fromEntries(t.lists.filter((l) => given(d[l.key])).map((l) => [l.key, d[l.key]])),
    },
  }
}

// Any card as it is kept, in `cards` (D-538 phase 4 step 4.5): a workspace's own type's as cardDoc gives it, one of
// the six's turned by its type. What the ops' doc store holds, so every op writes the six as it writes any card.
export function storedCard(c: Card): CardDoc {
  const d = cardDoc(c)
  if (isOwnTypeId(c.type)) return d
  const stored = { ...toCardsDoc(c.type, d), id: c.id } as CardDoc
  // Read back, it gives this very card again (cardDoc's memo), so a copy of the workspace keeps its objects.
  readBack.set(stored, d as StoredCard)
  return stored
}

// One of the six's `cards` docs in the shape a card is read from (`fromCardsDoc`, with its id): the same object for the
// same doc, so a card that didn't change stays the same object, and what's drawn from it stays memoised.
const readBack = new WeakMap<object, StoredCard>()
export function readShape(d: StoredCard & { id: string }): StoredCard {
  let back = readBack.get(d)
  if (!back) {
    back = { ...fromCardsDoc(d).doc, id: d.id }
    readBack.set(d, back)
  }
  return back
}

// A change to one of the six's fields, named as its own collection names them, renamed for its `cards` doc (step 2.4):
// the title and notes to `title` and `body`, a field of its own to `values.<key>`, the rest as it is. `nested` for a
// merged set (its own fields in a `values` map, merged into what's there); else dot paths, as an update takes them.
export function toCardsFields(type: AnyType, fields: StoredCard, nested = false): StoredCard {
  const t = typeDef(type)
  const own = new Set(t.fields.map((f) => f.key))
  return renamed(fields, (k) => (k === t.titleKey ? 'title' : k === t.notesKey ? 'body' : own.has(k) ? IN_VALUES : k), nested)
}

// Where a changed field goes in the new shape: a top-level name, or into `values`.
const IN_VALUES = Symbol('values')
function renamed(fields: StoredCard, to: (key: string) => string | typeof IN_VALUES, nested: boolean): StoredCard {
  const out: StoredCard = {}
  const values: StoredCard = {}
  for (const [k, v] of Object.entries(fields)) {
    const where = to(k)
    if (where !== IN_VALUES) out[where] = v
    else if (nested) values[k] = v
    else out[`values.${k}`] = v
  }
  if (nested && Object.keys(values).length) out.values = values
  return out
}

// A list's rows kept apart from their card (step 2.5): a competitor's features, today `competitorFeatures/{id}` with
// the competitor's id and their fields at the top, become `items/{id}` with the card's id, the list's key and their fields
// in `values`, its match (`ours`) at the top. The same id both ways, so an old comparison's `competitorFeatureId` keeps
// pointing at the row. Only the
// lists kept apart move: a feature's criteria stay on its card (scored, a matrix's rows point at them, D-249).
export const ITEMS = 'items'
// The rows' collection before the move.
export const COMPETITOR_FEATURES = 'competitorFeatures'
// The list they are: the pack's one list matched to another type's cards (a competitor's features, a feature ≈ ours).
export const FEATURE_LIST = typesInOrder().flatMap((t) => t.lists).find((l) => l.matches)!.key
// A row's own fields (firestore.rules' validCompetitorFeature), kept in `values`.
const ROW_VALUES = ['name', 'description', 'category', 'availability', 'url'] as const
const ROW_TIMES = ['createdAt', 'updatedAt'] as const
// Kept at the top in both shapes: the card of ours a row matches (D-538 phase 4 step 4.4), as any list's row's.
const ROW_TOP = [...ROW_TIMES, 'ours'] as const
const pick = (d: StoredCard, keys: readonly string[]) => Object.fromEntries(keys.filter((k) => given(d[k])).map((k) => [k, d[k]]))

// A competitor's feature, as kept before the move, as an `items` doc.
export function toItemDoc(d: StoredCard): StoredCard {
  return { cardId: d.competitorId, list: FEATURE_LIST, values: pick(d, ROW_VALUES), ...pick(d, ROW_TOP) }
}

// An `items` doc back in the old shape: what the app reads (`ws.competitorFeatures`) and the old rules take.
export function fromItemDoc(d: StoredCard): StoredCard {
  return { competitorId: d.cardId, ...pick((d.values ?? {}) as StoredCard, ROW_VALUES), ...pick(d, ROW_TOP) }
}

// A change to a feature row, named as before, renamed for its `items` doc: the competitor to `cardId`, a field of its own
// to `values.<key>` (or a `values` map for a merged set), the rest as it is.
export function toItemFields(fields: StoredCard, nested = false): StoredCard {
  return renamed(fields, (k) => (k === 'competitorId' ? 'cardId' : (ROW_VALUES as readonly string[]).includes(k) ? IN_VALUES : k), nested)
}
