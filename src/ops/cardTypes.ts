// A workspace's own card types as ops (D-502, docs/specs/card-types.md §7.2's first slice): `create_card_type` makes
// one (a `cardTypes/` doc), and a card of one is written in the `cards` collection with its fields in `values`
// (§5.2). The type is known to the registry as soon as the op builds, so a card of it later in the same batch is drawn
// in the preview as the real write would be. Pure: no Firebase.
import { findType, setOwnTypes, typesInOrder } from '../model/cardTypes'
import { fieldKeyFor, FIELD_PLACES, isOwnTypeId, ownTypeDef, OWN_FIELD_KINDS, OWN_TONES, typeIdFor, type CardTypeDoc, type FieldPlace, type OwnFieldKind, type StoredField } from '../model/ownTypes'
import { LONG_TEXT_MAX, OWN_FACE_ROWS_MAX, OWN_TYPE_FIELDS_MAX, OWN_TYPE_MEANING_MAX, OWN_TYPE_NAME_MAX, OWN_TYPE_OPTIONS_MAX, OWN_TYPES_MAX, TAG_MAX, TAGS_MAX, TITLE_MAX } from '../model/limits'
import { kept, norm } from '../model/words'
import type { AnyType } from '../model/cards'
import { DELETE, type OpCtx, type Plan } from './types'
import { handleOf, refuse } from './util'

const OP = 'create_card_type'

export type CreateCardTypeArgs = {
  name: string
  plural?: string
  tone?: string
  meaning?: string
  fields?: { label: string; kind?: string; options?: string[]; show?: string }[]
  handle?: string
  // A person making one in the card types window names it first and says what it means after; the agent always says.
  meaningLater?: boolean
}

const placeOf = (v: unknown): FieldPlace | undefined => ((FIELD_PLACES as readonly string[]).includes(String(v)) ? (v as FieldPlace) : undefined)
const optionsOf = (v: unknown) => (Array.isArray(v) ? v : []).map((o) => kept(o, TAG_MAX)).filter(Boolean).slice(0, OWN_TYPE_OPTIONS_MAX)
const faceCount = (fields: StoredField[]) => fields.filter((f) => f.show === 'face').length

export function createCardType(ctx: OpCtx, args: CreateCardTypeArgs): Plan {
  const name = kept(args.name, OWN_TYPE_NAME_MAX)
  if (!name) refuse(OP, 'a card type needs a name', `name it in a word or two (≤ ${OWN_TYPE_NAME_MAX} characters), as one card is called: "Partner"`)
  const meaning = kept(args.meaning, OWN_TYPE_MEANING_MAX)
  if (!meaning && !args.meaningLater) refuse(OP, 'a card type needs its meaning', 'say in one or two sentences what one is and when to make one')
  const id = typeIdFor(name)
  // The workspace's as it stands in this batch (a type only previewed and dropped is not one), and the pack's.
  const here = [...typesInOrder(), ...(ctx.ws.cardTypes ?? []).map(ownTypeDef)]
  const same = here.find((t) => t.id === id || norm(t.name) === norm(name) || norm(t.plural) === norm(name))
  if (same) refuse(OP, `there is already a card type "${same.name}" (${same.id})`, `use it: create_card with type ${same.id}`)
  if ((ctx.ws.cardTypes?.length ?? 0) >= OWN_TYPES_MAX) refuse(OP, `a workspace holds at most ${OWN_TYPES_MAX} card types of its own`, 'use one that is there')
  const tone = (OWN_TONES as readonly string[]).includes(String(args.tone)) ? String(args.tone) : OWN_TONES[(ctx.ws.cardTypes?.length ?? 0) % OWN_TONES.length]
  const fields = (args.fields ?? []).slice(0, OWN_TYPE_FIELDS_MAX).flatMap((f) => {
    const label = kept(f?.label, OWN_TYPE_NAME_MAX)
    if (!label) return []
    const kind = (OWN_FIELD_KINDS as readonly string[]).includes(String(f.kind)) ? (f.kind as OwnFieldKind) : 'text'
    const options = kind === 'choice' ? optionsOf(f.options) : undefined
    const show = placeOf(f.show)
    return [{ key: fieldKeyFor(label), label, kind, ...(options ? { options } : {}), ...(show ? { show } : {}) }]
  })
  const doc: CardTypeDoc = {
    id,
    name,
    ...(kept(args.plural, OWN_TYPE_NAME_MAX) ? { plural: kept(args.plural, OWN_TYPE_NAME_MAX) } : {}),
    tone,
    ...(meaning ? { meaning } : {}),
    ...(fields.length ? { fields } : {}),
    createdAt: ctx.now,
    createdBy: ctx.actor.uid,
  }
  // Known at once: a card of it later in this batch is checked and drawn as the real write will be.
  setOwnTypes([ownTypeDef(doc)])
  const { id: _id, ...set } = doc
  return { op: OP, label: `add card type ${name}`, writes: [{ coll: 'cardTypes', id, set }], ids: { [handleOf(args)]: id }, meta: { kind: 'card type' } }
}

const UPDATE = 'update_card_type'

export type UpdateCardTypeArgs = {
  type: string
  name?: string
  plural?: string
  tone?: string
  meaning?: string
  // Every field, in the order it shows: one already there named by its key (its label may change), a new one without.
  // Taking one away, or changing an existing one's kind, comes later (card-types.md §5.3, step 3.4).
  fields?: { key?: string; label: string; kind?: string; options?: string[]; show?: string }[]
}

// Changes a workspace's own type (card-types.md §5.3: renaming anything, adding a field, its place, its order), the
// cards of it following at once since they read it. One undo step; nothing written when nothing changes.
export function updateCardType(ctx: OpCtx, args: UpdateCardTypeArgs): Plan {
  const had = (ctx.ws.cardTypes ?? []).find((t) => t.id === args.type)
  if (!had) refuse(UPDATE, `${String(args.type)} isn't a card type of this workspace`, isOwnTypeId(args.type) ? 'make it first with create_card_type' : "the Founder pack's six can't be changed; a workspace's own type's id starts with ct-")
  const patch: Record<string, unknown> = {}
  if (args.name !== undefined) {
    const name = kept(args.name, OWN_TYPE_NAME_MAX)
    if (!name) refuse(UPDATE, 'a card type needs a name', 'name it in a word or two')
    const others = [...typesInOrder(), ...(ctx.ws.cardTypes ?? []).filter((t) => t.id !== had.id).map(ownTypeDef)]
    const same = others.find((t) => norm(t.name) === norm(name) || norm(t.plural) === norm(name))
    if (same) refuse(UPDATE, `there is already a card type "${same.name}" (${same.id})`, 'pick another name')
    if (name !== had.name) patch.name = name
  }
  if (args.plural !== undefined) {
    const plural = kept(args.plural, OWN_TYPE_NAME_MAX)
    if (plural !== (had.plural ?? '')) patch.plural = plural || DELETE
  }
  if (args.tone !== undefined) {
    if (!(OWN_TONES as readonly string[]).includes(String(args.tone))) refuse(UPDATE, `${String(args.tone)} isn't one of the own colours`, `one of ${OWN_TONES.join(', ')}`)
    if (args.tone !== had.tone) patch.tone = args.tone
  }
  if (args.meaning !== undefined) {
    const meaning = kept(args.meaning, OWN_TYPE_MEANING_MAX)
    if (meaning !== (had.meaning ?? '')) patch.meaning = meaning || DELETE
  }
  if (args.fields !== undefined) {
    const fields = fieldsAfter(had.fields ?? [], args.fields)
    if (JSON.stringify(fields) !== JSON.stringify(had.fields ?? [])) patch.fields = fields
  }
  if (!Object.keys(patch).length) return { op: UPDATE, label: `change card type ${had.name}`, writes: [], ids: {}, meta: { kind: 'card type' } }
  const after = { ...had, ...patch } as Record<string, unknown>
  for (const [k, v] of Object.entries(patch)) if (v === DELETE) delete after[k]
  // Known at once, as a new one is: the cards drawn in the preview read it.
  setOwnTypes([ownTypeDef(after as CardTypeDoc)])
  return {
    op: UPDATE,
    label: `change card type ${String(after.name)}`,
    writes: [{ coll: 'cardTypes', id: had.id, patch: { ...patch, updatedAt: ctx.now } }],
    ids: {},
    meta: { kind: 'card type' },
  }
}

// The fields as they will be: every one there kept (its key and kind), a new one keyed by its label.
function fieldsAfter(had: StoredField[], given: NonNullable<UpdateCardTypeArgs['fields']>): StoredField[] {
  if (given.length > OWN_TYPE_FIELDS_MAX) refuse(UPDATE, `a card type has at most ${OWN_TYPE_FIELDS_MAX} fields`, 'keep the ones that matter')
  const byKey = new Map(had.map((f) => [f.key, f]))
  const taken = new Set(had.map((f) => f.key))
  const out: StoredField[] = []
  for (const g of given) {
    const label = kept(g?.label, OWN_TYPE_NAME_MAX)
    if (!label) refuse(UPDATE, 'a field needs a label', 'name it as it reads on the card')
    const old = g.key ? byKey.get(g.key) : undefined
    const show = placeOf(g.show) ?? old?.show
    if (old) {
      if (g.kind !== undefined && g.kind !== old.kind) refuse(UPDATE, `${old.label}'s kind can't change yet`, 'make a new field of that kind')
      let options = old.options
      if (old.kind === 'choice' && g.options !== undefined) {
        options = optionsOf(g.options)
        const lost = (old.options ?? []).filter((o) => !options!.includes(o))
        if (lost.length) refuse(UPDATE, `${old.label}'s values can't be taken away yet (${lost.join(', ')})`, 'add new ones beside them')
      }
      out.push({ key: old.key, label, kind: old.kind, ...(options ? { options } : {}), ...(show ? { show } : {}) })
      continue
    }
    if (g.key) refuse(UPDATE, `there is no field ${g.key}`, 'leave the key out for a new field')
    const kind = (OWN_FIELD_KINDS as readonly string[]).includes(String(g.kind)) ? (g.kind as OwnFieldKind) : 'text'
    const options = kind === 'choice' ? optionsOf(g.options) : undefined
    const base = fieldKeyFor(label)
    let key = base
    for (let n = 2; taken.has(key); n++) key = `${base}-${n}`
    taken.add(key)
    out.push({ key, label, kind, ...(options ? { options } : {}), ...(show ? { show } : {}) })
  }
  const gone = had.filter((f) => !out.some((o) => o.key === f.key))
  if (gone.length) refuse(UPDATE, `a field can't be taken away yet (${gone.map((f) => f.label).join(', ')})`, 'keep it in the list')
  if (faceCount(out) > OWN_FACE_ROWS_MAX) refuse(UPDATE, `a card's face shows at most ${OWN_FACE_ROWS_MAX} fields`, 'show the others in its panel')
  return out
}

// A card of a workspace's own type: what every card has, its type and its fields in `values`, each field named by its
// label or its key; a field the type hasn't is refused with the ones it has.
// `base`: the values the card has (by key), which the given ones change; '' or null clears one.
export function ownCardSet(op: string, type: AnyType, fields: Record<string, unknown> | undefined, values: Record<string, unknown> | undefined, base: Record<string, string | number> = {}): Record<string, unknown> {
  const def = findType(type)
  if (!def || !isOwnTypeId(type)) refuse(op, `${String(type)} isn't a card type here`, 'make it first with create_card_type, or use a type the workspace has')
  const out: Record<string, unknown> = { type }
  const f = fields ?? {}
  if (typeof f.notes === 'string' && f.notes.trim()) out.body = f.notes.slice(0, LONG_TEXT_MAX)
  if (Array.isArray(f.tags)) out.tags = f.tags.map((t) => kept(t, TAG_MAX)).filter(Boolean).slice(0, TAGS_MAX)
  const other = Object.keys(f).filter((k) => !['notes', 'tags', 'title', 'name'].includes(k))
  const given = { ...Object.fromEntries(other.map((k) => [k, f[k]])), ...(values ?? {}) }
  const byName = new Map(def.fields.flatMap((x) => [[norm(x.key), x], [norm(x.label), x]] as const))
  const kept_: Record<string, string | number> = Object.fromEntries(Object.entries(base).filter(([k]) => def.fields.some((x) => x.key === k)))
  for (const [k, v] of Object.entries(given)) {
    const field = byName.get(norm(k))
    if (!field) refuse(op, `${def.name} has no field "${k}"`, def.fields.length ? `its fields: ${def.fields.map((x) => x.label).join(', ')}; anything else goes in notes` : 'it has no fields: put it in notes')
    if (v === null || v === undefined || v === '') {
      delete kept_[field.key]
      continue
    }
    if (field.kind === 'number') {
      const n = typeof v === 'number' ? v : Number(String(v).replace(/[^\d.-]/g, ''))
      if (Number.isFinite(n)) kept_[field.key] = n
    } else if (field.kind === 'choice') {
      const pick = field.options?.find((o) => norm(o) === norm(String(v)))
      if (!pick) refuse(op, `"${String(v)}" isn't one of ${def.name}'s ${field.label}`, `one of: ${(field.options ?? []).join(', ')}`)
      kept_[field.key] = pick
    } else kept_[field.key] = String(v).slice(0, field.kind === 'long' ? LONG_TEXT_MAX : TITLE_MAX)
  }
  if (Object.keys(kept_).length) out.values = kept_
  return out
}
