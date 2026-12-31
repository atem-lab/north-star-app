// Phase 2's move (D-499, docs/specs/card-types.md §5.2, step 2.1): one of Test an idea's six's cards as files made
// before D-538 phase 4 step 4.5 keep it, in its type's own collection (`customers/`, `competitors/`…), turned into the
// one `cards` collection's shape every card is kept in: the title (a competitor's `name`) as `title`, the notes (a
// competitor's `notes`, any other's `body`) as `body`, its own fields into `values` by key; what every card has stays
// top-level. A list kept on the card (a feature's criteria) stays top-level under its key; a list kept apart (a
// competitor's features) is `items` (step 2.5, below). The id is the same both ways, so links, places, threads, tasks
// and evidence keep pointing at the card.
// Pure: no Firebase. An older file's import reads through it (io/bundle.ts); the move script that used it once
// (step 2.7) is in git history (card-types.md step 2.8).
import { typeDef, typesInOrder } from './cardTypes'
import type { AnyType } from './cards'

// A doc as stored, without its id.
export type StoredCard = Record<string, unknown>

// What every card has, top-level in both shapes (firestore.rules' `cardKeys`, less the title and notes; `memberIds` for
// a type that holds cards).
// A tested card's status is one of its fields, in `values` (D-538 phase 4 step 4.2); one kept on top before is read
// still, until step 5 moves it.
const EVERY = ['pieceId', 'x', 'y', 'tags', 'folded', 'memberIds', 'w', 'h', 'stageAt', 'createdAt', 'updatedAt'] as const

const given = (v: unknown) => v !== undefined
// Where the old shape kept a card's title and notes: a competitor its `name` and `notes`, the others `title` and `body`.
const oldKeys = (type: AnyType) => (type === 'competitor' ? { title: 'name', notes: 'notes' } : { title: 'title', notes: 'body' }) // kit-ok: an older file's shape, which named its keys by the type

// One of the six's docs, from its own collection, as a `cards` doc.
export function toCardsDoc(type: AnyType, d: StoredCard): StoredCard {
  const t = typeDef(type)
  const old = oldKeys(type)
  const own = t.fields.filter((f) => given(d[f.key]))
  const lists = t.lists.filter((l) => given(d[l.key]))
  return {
    type,
    ...Object.fromEntries(EVERY.filter((k) => given(d[k])).map((k) => [k, d[k]])),
    title: d[old.title] ?? '',
    ...(given(d[old.notes]) && { body: d[old.notes] }),
    ...(own.length > 0 && { values: Object.fromEntries(own.map((f) => [f.key, d[f.key]])) }),
    ...Object.fromEntries(lists.map((l) => [l.key, d[l.key]])),
  }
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
