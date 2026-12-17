// A workspace's own card types as ops (D-502, docs/specs/card-types.md §7.2's first slice): `create_card_type` makes
// one (a `cardTypes/` doc), and a card of one is written in the `cards` collection with its fields in `values`
// (§5.2). The type is known to the registry as soon as the op builds, so a card of it later in the same batch is drawn
// in the preview as the real write would be. Pure: no Firebase.
import { findType, setOwnTypes, typesInOrder } from '../model/cardTypes'
import { fieldKeyFor, isOwnTypeId, ownTypeDef, OWN_FIELD_KINDS, OWN_TONES, typeIdFor, type CardTypeDoc, type OwnFieldKind } from '../model/ownTypes'
import { LONG_TEXT_MAX, OWN_TYPE_FIELDS_MAX, OWN_TYPE_MEANING_MAX, OWN_TYPE_NAME_MAX, OWN_TYPE_OPTIONS_MAX, OWN_TYPES_MAX, TAG_MAX, TAGS_MAX, TITLE_MAX } from '../model/limits'
import { kept, norm } from '../model/words'
import type { AnyType } from '../model/cards'
import type { OpCtx, Plan } from './types'
import { handleOf, refuse } from './util'

const OP = 'create_card_type'

export type CreateCardTypeArgs = {
  name: string
  plural?: string
  tone?: string
  meaning: string
  fields?: { label: string; kind?: string; options?: string[] }[]
  handle?: string
}

export function createCardType(ctx: OpCtx, args: CreateCardTypeArgs): Plan {
  const name = kept(args.name, OWN_TYPE_NAME_MAX)
  if (!name) refuse(OP, 'a card type needs a name', `name it in a word or two (≤ ${OWN_TYPE_NAME_MAX} characters), as one card is called: "Partner"`)
  const meaning = kept(args.meaning, OWN_TYPE_MEANING_MAX)
  if (!meaning) refuse(OP, 'a card type needs its meaning', 'say in one or two sentences what one is and when to make one')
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
    const options = kind === 'choice' ? (f.options ?? []).map((o) => kept(o, TAG_MAX)).filter(Boolean).slice(0, OWN_TYPE_OPTIONS_MAX) : undefined
    return [{ key: fieldKeyFor(label), label, kind, ...(options ? { options } : {}) }]
  })
  const doc: CardTypeDoc = {
    id,
    name,
    ...(kept(args.plural, OWN_TYPE_NAME_MAX) ? { plural: kept(args.plural, OWN_TYPE_NAME_MAX) } : {}),
    tone,
    meaning,
    ...(fields.length ? { fields } : {}),
    createdAt: ctx.now,
    createdBy: ctx.actor.uid,
  }
  // Known at once: a card of it later in this batch is checked and drawn as the real write will be.
  setOwnTypes([ownTypeDef(doc)])
  const { id: _id, ...set } = doc
  return { op: OP, label: `add card type ${name}`, writes: [{ coll: 'cardTypes', id, set }], ids: { [handleOf(args)]: id }, meta: { kind: 'card type' } }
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
