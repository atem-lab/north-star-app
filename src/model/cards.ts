// What a card is, without Firebase (S3, D-312): its types, fields and the doc → card conversion. data/cards.ts re-exports
// all of it under the same names and keeps the writes.
import { GRID } from './grid'
import { TITLE_MAX } from './limits'
import { findType, typeDef, typeMap, typesInOrder } from './cardTypes'
import { OWN_CARDS, isOwnTypeId } from './ownTypes'
export { TITLE_MAX }

// One value of a card's field: text, a number, or several words (D-538's `choices`).
export type CardValue = string | number | string[]

export const CARD_TYPES = ['customer', 'problem', 'competitor', 'idea', 'feature'] as const
export type CardType = (typeof CARD_TYPES)[number]
// A package (D-239, the old board's D-141): a slice of the chain as one card, made from a selection, never from `+`.
// Every card on a plane is one of these.
export type AnyType = CardType | 'package'
// Every type in the flow's order, and the collection each is kept in until phase 2: read from the Founder pack (D-499).
// The ids above stay written out while a type's id is a TypeScript union; a test holds them to the pack.
export const ALL_TYPES: AnyType[] = typesInOrder().map((t) => t.id)

// A workspace's own type answers too: its cards are in `cards` (ownTypes.ts).
export const CARD_COLLECTION = typeMap((t) => t.collection)
// Every collection a card is kept in: the pack's and the one for a workspace's own types.
export const CARD_COLLECTIONS: readonly string[] = [...typesInOrder().map((t) => t.collection), OWN_CARDS]
export const isCardCollection = (c: string) => CARD_COLLECTIONS.includes(c)

// Every card is the same rectangle (D-055): 8 × 4 grid steps, so a snapped card has a mark on each corner.
export const CARD = { w: 8 * GRID, h: 4 * GRID }
// A wide card (D-538 step 1.5, card-types.md §4.2): a type that says so, 12 grid steps across; as tall.
export const CARD_WIDE_W = 12 * GRID
// How wide a card of a type is on a plane (D-538 step 1.5): 12 grid steps for a type that says so, else 8; and the box
// a card takes there, before it grows (a list open, parts folded), where it is.
export const cardWidth = (type: string | null | undefined): number => (findType(type)?.face.wide ? CARD_WIDE_W : CARD.w)
export const cardBoxOf = (c: { x: number; y: number; type: string }) => ({ x: c.x, y: c.y, w: cardWidth(c.type), h: CARD.h })

// What the card shows besides its title (D-152, D-205): set from the side panel, which isn't back yet, so for now only
// read. A customer, problem or idea has a status (D-137); a competitor its regions (D-145); a feature its priority,
// status, impact and effort (D-138); all of them tags (D-056).
import type { Validation } from './cardValues'
export type { Validation }
export type CardFields = {
  tags?: string[]
  validation?: Validation
  regions?: string[]
  priority?: string
  status?: string
  impact?: string
  effort?: string
  // Its notes (D-219): a competitor's `notes`, every other card's `body`.
  notes?: string
  // A competitor's profile (D-219): what it does, for whom, its price, its site.
  description?: string
  audience?: string
  pricing?: string
  url?: string
  // A feature's must-haves (D-133), which a matrix scores.
  criteria?: { id: string; text: string }[]
  // A feature's parts folded into it as names beside it (D-164, D-225), or a package's members (D-239); only `true`.
  folded?: boolean
  // A package's members (D-239): cards on its plane, by id; ones gone are skipped, never cleaned up (D-141).
  memberIds?: string[]
  // A holder's frame as drawn or resized (D-531, docs/specs/holders.md): its size while open, its top-left `x`, `y`.
  // None (one made before): drawn round its members.
  w?: number
  h?: number
  // A workspace's own type's fields, by key (ownTypes.ts, card-types.md §5.2).
  values?: Record<string, CardValue>
  // When it last moved to another stage (D-536, stage.ts): its face says how long it has stood there.
  stageAt?: number
}

// The value lists a card's fields take (cardValues.ts, so the Founder pack can read them without reading this file).
export { VALIDATIONS, PRIORITIES, FEATURE_PRIORITIES, FEATURE_STATUSES, ALL_STATUSES, FEATURE_IMPACTS, FEATURE_EFFORTS } from './cardValues'

// `on`: set when the card is shown on a plane that isn't its home (D-281, `cardsOn`); x/y and `folded` are then its
// place's there, and its spot is written there. `planes`: every plane it's on, its home first, when that's more than its
// home (set as the workspace loads).
// `createdAt`/`updatedAt`: copied from its doc when there (the agent's read layer, S10: what's new, by time).
export type Card = { id: string; type: AnyType; pieceId: string; title: string; x: number; y: number; on?: string; planes?: string[]; createdAt?: number; updatedAt?: number } & CardFields

// Whether a card is on a plane: its home or one it was brought to (D-281).
export const isOnPlane = (c: Pick<Card, 'pieceId' | 'planes'>, plane: string) => c.pieceId === plane || !!c.planes?.includes(plane)

// Docs of `cards`, every type's (D-538 phase 4 step 4.5b): its title, its notes as `body`, its fields in `values`; one
// without a plane (`pieceId`) isn't the app's and is left out.
export type CardDoc = { id: string; type?: string; pieceId?: string; title?: string; x?: number; y?: number; body?: string; createdAt?: number; updatedAt?: number } & CardFields

// One of Test an idea's six's fields (a status, a competitor's regions and profile, a feature's plan) are kept in its
// `values` as any type's are, and read to the top of its card, where every screen reads them.

// A doc that didn't change (the same object, hooks.ts) gives the same card, so what's drawn from it stays memoised.
// A card of an own type also asks what its type was given then (`as`): the same doc reads otherwise once that is switched.
const made = new WeakMap<CardDoc, { card: Card; as: string }>()
const givenOf = (type: AnyType) => (isOwnTypeId(type) ? typeDef(type).fields.filter((f) => f.given) : [])
const asOf = (type: AnyType) => givenOf(type).map((f) => f.key).join()
// Its plan (priority, impact, effort) and its validation, a workspace's own type's from its `values` while the type is
// given them (D-523, D-525), so what reads a card's plan or status reads every type's alike.
function ratedOf(type: AnyType, d: CardDoc): Pick<CardFields, 'priority' | 'status' | 'impact' | 'effort' | 'validation'> {
  // One of the six's from its values; a status kept on top before (D-538 phase 4 step 4.2) read until the move.
  if (!isOwnTypeId(type)) {
    const v = (d.values ?? {}) as Record<string, unknown> as CardFields
    return { priority: v.priority, status: v.status, impact: v.impact, effort: v.effort, validation: v.validation ?? d.validation }
  }
  const given = givenOf(type)
  const held = (key: string) => {
    const v = d.values?.[key]
    return typeof v === 'string' && given.find((f) => f.key === key)?.options?.includes(v) ? v : undefined
  }
  return { priority: held('priority'), status: undefined, impact: held('impact'), effort: held('effort'), validation: held('validation') as Validation | undefined }
}

export function toCards(type: AnyType, docs: CardDoc[]): Card[] {
  const as = asOf(type)
  return docs.flatMap((d) => {
    const kept = made.get(d)
    if (kept && kept.as === as) return [kept.card]
    const lifted = (isOwnTypeId(type) ? {} : (d.values ?? {})) as CardFields
    const out: Card[] = d.pieceId
      ? [
          {
            id: d.id,
            type,
            pieceId: d.pieceId,
            title: d.title ?? '',
            x: d.x ?? 0,
            y: d.y ?? 0,
            tags: d.tags,
            regions: lifted.regions,
            ...ratedOf(type, d),
            notes: d.body,
            description: lifted.description,
            audience: lifted.audience,
            pricing: lifted.pricing,
            url: lifted.url,
            criteria: d.criteria,
            folded: d.folded,
            memberIds: d.memberIds,
            ...(typeof d.w === 'number' && typeof d.h === 'number' ? { w: d.w, h: d.h } : {}),
            // One of the six's fields are at the top (`lifted`), never in `values` too.
            ...(isOwnTypeId(type) && d.values && typeof d.values === 'object' ? { values: d.values } : {}),
            ...(typeof d.stageAt === 'number' ? { stageAt: d.stageAt } : {}),
            ...(typeof d.createdAt === 'number' ? { createdAt: d.createdAt } : {}),
            ...(typeof d.updatedAt === 'number' ? { updatedAt: d.updatedAt } : {}),
          },
        ]
      : []
    if (out[0]) made.set(d, { card: out[0], as })
    return out
  })
}

// The other way (ops' project, S3): the card's own doc fields, as toCards reads them back. Lossless for every field
// toCards reads (`toCards(t, [cardDoc(c)])` gives `c` back, without `planes`/`on`, which come from places); its times
// (createdAt, updatedAt) when it has them (a doc's server timestamps that aren't numbers yet are left out).
export function cardDoc(c: Card): CardDoc {
  const d: Record<string, unknown> = { id: c.id, type: c.type, pieceId: c.pieceId, title: c.title, x: c.x, y: c.y }
  // What a type is given or has is in its `values`, never beside them: one of the six's from what its card shows.
  const own = isOwnTypeId(c.type)
  for (const k of ['tags', 'criteria', 'folded', 'memberIds', 'w', 'h', 'stageAt', 'createdAt', 'updatedAt'] as const) if (c[k] !== undefined) d[k] = c[k]
  if (own && c.values !== undefined) d.values = c.values
  if (!own) {
    const values = Object.fromEntries(typeDef(c.type).fields.flatMap((f) => {
      const v = (c as Record<string, unknown>)[f.key]
      return v === undefined ? [] : [[f.key, v]]
    }))
    if (Object.keys(values).length) d.values = values
  }
  if (c.notes !== undefined) d.body = c.notes
  // Read back unchanged, the doc gives this very card (toCards' memo), so a copy of the workspace keeps its objects.
  if (!c.planes && !c.on) made.set(d as CardDoc, { card: c, as: asOf(c.type) })
  return d as CardDoc
}
