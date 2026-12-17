// Phase 2's move (D-499, docs/specs/card-types.md §5.2, step 2.1): one of the Founder pack's cards as kept today, in
// its type's own collection (`customers/`, `competitors/`…), turned into the one `cards` collection's shape the
// workspace's own types already use (D-502), and back. Read from the type, never its name: the title from its
// `titleKey`, the notes from its `notesKey` into `body`, its own fields into `values` by key; what every card has stays
// top-level. A list kept on the card (a feature's criteria) stays top-level under its key until step 2.5 makes lists
// `items`. The id is the same both ways, so links, places, threads, tasks and evidence keep pointing at the card.
// Pure: no Firebase. The move script (step 2.7) and import's v2 converter (step 2.6) both use it.
import { typeDef } from './cardTypes'
import type { AnyType } from './cards'

// A doc as stored, without its id.
export type StoredCard = Record<string, unknown>

// What every card has, top-level in both shapes (firestore.rules' `cardKeys`, less the title and notes, which each
// type names; `memberIds` for a type that holds cards).
const EVERY = ['pieceId', 'x', 'y', 'tags', 'folded', 'validation', 'memberIds', 'createdAt', 'updatedAt'] as const

const given = (v: unknown) => v !== undefined

// One of the six's docs, from its own collection, as a `cards` doc.
export function toCardsDoc(type: AnyType, d: StoredCard): StoredCard {
  const t = typeDef(type)
  const own = t.fields.filter((f) => f.key !== 'validation' && given(d[f.key]))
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
      ...Object.fromEntries(t.fields.filter((f) => f.key !== 'validation' && given(values[f.key])).map((f) => [f.key, values[f.key]])),
      ...Object.fromEntries(t.lists.filter((l) => given(d[l.key])).map((l) => [l.key, d[l.key]])),
    },
  }
}

// A change to one of the six's fields, named as its own collection names them, renamed for its `cards` doc (step 2.4):
// the title and notes to `title` and `body`, a field of its own to `values.<key>`, the rest as it is. `nested` for a
// merged set (its own fields in a `values` map, merged into what's there); else dot paths, as an update takes them.
export function toCardsFields(type: AnyType, fields: StoredCard, nested = false): StoredCard {
  const t = typeDef(type)
  const own = new Set(t.fields.filter((f) => f.key !== 'validation').map((f) => f.key))
  const out: StoredCard = {}
  const values: StoredCard = {}
  for (const [k, v] of Object.entries(fields)) {
    if (k === t.titleKey) out.title = v
    else if (k === t.notesKey) out.body = v
    else if (own.has(k)) {
      if (nested) values[k] = v
      else out[`values.${k}`] = v
    } else out[k] = v
  }
  if (nested && Object.keys(values).length) out.values = values
  return out
}

// Whether a workspace keeps the six in `cards` (its doc's `cardsIn`, set by the move script, step 2.7).
export const cardsMoved = (workspace: { cardsIn?: unknown } | null | undefined) => workspace?.cardsIn === 'cards'
