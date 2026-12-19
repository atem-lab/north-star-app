// A workspace's own card types as ops (D-502, docs/specs/card-types.md §7.2's first slice): `create_card_type` makes
// one (a `cardTypes/` doc), and a card of one is written in the `cards` collection with its fields in `values`
// (§5.2). A card of it later in the same batch is built on the projection, whose types hold it (registry.ts' build);
// nothing here writes the registry. Pure: no Firebase.
import { findType, typesInOrder, type CardTypeDef, type TypeField } from '../model/cardTypes'
import { fieldKeyFor, FIELD_PLACES, fieldsMax, isOwnTypeId, isTypeIcon, listOf, TYPE_ICONS, ownTypeDef, OWN_FIELD_KINDS, OWN_ROLES, OWN_TONES, PLAN_FIELDS, PLAN_KEYS, readNumber, ROW_NAME, SAFE_TURNS, typeIdFor, type CardTypeDoc, type FieldPlace, type LinkSteps, type OwnFieldKind, type StoredField, type StoredList } from '../model/ownTypes'
import { LONG_TEXT_MAX, OWN_FACE_ROWS_MAX, OWN_TYPE_MEANING_MAX, OWN_TYPE_NAME_MAX, OWN_TYPE_OPTION_MAX, OWN_TYPE_OPTIONS_MAX, OWN_TYPES_MAX, OWN_LIST_FIELDS_MAX, PACKAGE_MEMBERS_MAX, TAG_MAX, TAGS_MAX, TITLE_MAX } from '../model/limits'
import { kept, norm } from '../model/words'
import { isOwnRef } from '../model/cardFields'
import type { Source } from '../model/source'
import type { AnyType } from '../model/cards'
import { DELETE, isDelete, type Delete, type OpCtx, type Plan, type Write } from './types'
import { handleOf, refuse } from './util'
import { linksAfter, linksWithout } from './typeLinks'
import { rowsGone } from './lens'

const OP = 'create_card_type'

export type CreateCardTypeArgs = {
  name: string
  plural?: string
  tone?: string
  // Its sign on its small card in the `+` menu (TYPE_ICONS); none: a star.
  icon?: string
  meaning?: string
  fields?: { label: string; kind?: string; options?: string[]; show?: string }[]
  // Its cards hold other cards, as a package does (phase 4).
  holds?: boolean
  // Its cards are rated by priority, impact and effort, for decks and priorities (D-523).
  plan?: boolean
  // `who`: its cards are who others are for, as a customer's are (D-523).
  role?: string
  // A list inside its cards (phase 4.2): what a row is called, its fields besides its name, the choice it's grouped by
  // (by label).
  list?: { one: string; many?: string; fields?: { label: string; kind?: string; options?: string[] }[]; groupBy?: string }
  // The types its cards link to (D-517).
  links?: LinkSteps['set']
  handle?: string
  // A person making one in the card types window names it first and says what it means after; the agent always says.
  meaningLater?: boolean
}

const placeOf = (v: unknown): FieldPlace | undefined => ((FIELD_PLACES as readonly string[]).includes(String(v)) ? (v as FieldPlace) : undefined)
const faceCount = (fields: StoredField[]) => fields.filter((f) => f.show === 'face').length
const kindOf = (v: unknown): OwnFieldKind => ((OWN_FIELD_KINDS as readonly string[]).includes(String(v)) ? (v as OwnFieldKind) : 'text')

// A choice's values as given: on one line within OWN_TYPE_OPTION_MAX each, at most OWN_TYPE_OPTIONS_MAX; one given twice (as
// typed, `norm`) refused, since a card holding it couldn't say which.
function choicesGiven(op: string, label: string, v: unknown): string[] {
  const list = (Array.isArray(v) ? v : []).map((o) => kept(o, OWN_TYPE_OPTION_MAX)).filter(Boolean)
  const twice = list.find((o, i) => list.findIndex((x) => norm(x) === norm(o)) !== i)
  if (twice) refuse(op, `${label} has the value "${twice}" twice`, 'give each value once')
  if (list.length > OWN_TYPE_OPTIONS_MAX) refuse(op, `${label} has more than ${OWN_TYPE_OPTIONS_MAX} values`, 'keep the ones that matter')
  return list
}

// Two fields of a type never share a label (as typed, `norm`): a card's values are named by it.
function labelsOnce(op: string, fields: StoredField[]) {
  const twice = fields.find((f, i) => fields.findIndex((x) => norm(x.label) === norm(f.label)) !== i)
  if (twice) refuse(op, `two fields are called "${twice.label}"`, 'give each field its own label')
}

function faceRoom(op: string, fields: StoredField[]) {
  if (faceCount(fields) > OWN_FACE_ROWS_MAX) refuse(op, `a card's face shows at most ${OWN_FACE_ROWS_MAX} fields`, 'show the others in its panel')
}

// Where every field shows, said: as given, and one not said on the face while it has room, else in the panel.
// Written so, a later change to one never moves another (faceRows reads a type with none said as its first ones).
function placed(fields: StoredField[]): StoredField[] {
  let room = OWN_FACE_ROWS_MAX - faceCount(fields)
  return fields.map((f) => ({ ...f, show: f.show ?? (room-- > 0 ? 'face' : 'panel') }))
}

// The fields a planned type may have beside the plan's three (D-523): none by their names, and room for them in what a
// card's `values` hold.
function planRoom(op: string, plan: boolean, fields: StoredField[]) {
  const max = fieldsMax({ plan })
  if (fields.length > max) refuse(op, `a card type has at most ${max} fields${plan ? ` beside its plan's ${PLAN_KEYS.length}` : ''}`, 'keep the ones that matter')
  const same = plan ? fields.find((f) => PLAN_FIELDS.some((p) => p.key === f.key || norm(p.label) === norm(f.label))) : undefined
  if (same) refuse(op, `its field ${same.label} stands where the plan's ${PLAN_FIELDS.map((p) => p.label).join(', ')} go`, 'delete that field first; what its cards held in it goes too')
}

// What a type is for, as given: one of OWN_ROLES, or null (nothing).
function roleGiven(op: string, v: unknown): string | null {
  if (v === null || (OWN_ROLES as readonly unknown[]).includes(v)) return v as string | null
  refuse(op, `${String(v)} isn't something a type can be for`, `${OWN_ROLES.join(', ')}, or null`)
}

export function createCardType(ctx: OpCtx, args: CreateCardTypeArgs): Plan {
  const name = kept(args.name, OWN_TYPE_NAME_MAX)
  if (!name) refuse(OP, 'a card type needs a name', `name it in a word or two (≤ ${OWN_TYPE_NAME_MAX} characters), as one card is called: "Partner"`)
  const meaning = kept(args.meaning, OWN_TYPE_MEANING_MAX)
  if (!meaning && !args.meaningLater) refuse(OP, 'a card type needs its meaning', 'say in one or two sentences what one is and when to make one')
  // The workspace's as it stands in this batch (a type only previewed and dropped is not one), and the pack's: only a
  // name is ever taken, never an id (decision 2; a renamed type's id is passed by `-2`).
  const mine = ctx.ws.cardTypes ?? []
  const here = [...typesInOrder(), ...mine.map(ownTypeDef)]
  const same = here.find((t) => norm(t.name) === norm(name) || norm(t.plural) === norm(name))
  if (same) refuse(OP, `there is already a card type "${same.name}" (${same.id})`, `use it: create_card with type ${same.id}`)
  if (mine.length >= OWN_TYPES_MAX) refuse(OP, `a workspace holds at most ${OWN_TYPES_MAX} card types of its own`, 'use one that is there')
  const id = typeIdFor(name, mine.map((t) => t.id))
  const tone = (OWN_TONES as readonly string[]).includes(String(args.tone)) ? String(args.tone) : OWN_TONES[mine.length % OWN_TONES.length]
  const given = Array.isArray(args.fields) ? args.fields : []
  const plan = args.plan === true
  const role = args.role === undefined ? null : roleGiven(OP, args.role)
  const keys: string[] = []
  const fields = placed(
    given.flatMap((f) => {
      const label = kept(f?.label, OWN_TYPE_NAME_MAX)
      if (!label) return []
      const kind = kindOf(f.kind)
      const options = kind === 'choice' ? choicesGiven(OP, label, f.options) : undefined
      const show = placeOf(f.show)
      const key = fieldKeyFor(label, keys)
      keys.push(key)
      return [{ key, label, kind, ...(options ? { options } : {}), ...(show ? { show } : {}) }]
    }),
  )
  planRoom(OP, plan, fields)
  labelsOnce(OP, fields)
  faceRoom(OP, fields)
  const doc: CardTypeDoc = {
    id,
    name,
    ...(kept(args.plural, OWN_TYPE_NAME_MAX) ? { plural: kept(args.plural, OWN_TYPE_NAME_MAX) } : {}),
    tone,
    ...(isTypeIcon(args.icon) ? { icon: args.icon } : {}),
    ...(meaning ? { meaning } : {}),
    ...(fields.length ? { fields } : {}),
    ...(args.holds === true ? { holds: true } : {}),
    ...(plan ? { plan } : {}),
    ...(role ? { role } : {}),
    ...(args.list ? { list: newList(OP, args.list) } : {}),
    createdAt: ctx.now,
    createdBy: ctx.actor.uid,
  }
  if (args.links !== undefined) {
    const links = linksAfter(OP, doc, { set: args.links }, new Set(here.map((t) => t.id)))
    if (links.length) doc.links = links
  }
  const { id: _id, ...set } = doc
  return { op: OP, label: `add card type ${name}`, writes: [{ coll: 'cardTypes', id, set }], ids: { [handleOf(args)]: id }, meta: { kind: 'card type' } }
}

// A list as given when it's made: its names, its fields keyed as a type's are (never `name`, the row's own), the choice
// it's grouped by named by its label.
function newList(op: string, l: NonNullable<CreateCardTypeArgs['list']>): StoredList {
  const one = kept(l?.one, OWN_TYPE_NAME_MAX)
  if (!one) refuse(op, "a list needs a name for one of its rows", 'say what a row is called: "product"')
  const given = Array.isArray(l.fields) ? l.fields : []
  if (given.length > OWN_LIST_FIELDS_MAX) refuse(op, `a list's rows have at most ${OWN_LIST_FIELDS_MAX} fields besides their name`, 'keep the ones that matter')
  const keys: string[] = [ROW_NAME]
  const fields: StoredField[] = given.flatMap((f) => {
    const label = kept(f?.label, OWN_TYPE_NAME_MAX)
    if (!label) return []
    const kind = kindOf(f.kind)
    const key = fieldKeyFor(label, keys)
    keys.push(key)
    return [{ key, label, kind, ...(kind === 'choice' ? { options: choicesGiven(op, label, f.options) } : {}) }]
  })
  labelsOnce(op, fields)
  const many = kept(l.many, OWN_TYPE_NAME_MAX)
  const group = l.groupBy === undefined ? undefined : fields.find((f) => norm(f.label) === norm(String(l.groupBy)) && f.kind === 'choice')
  if (l.groupBy !== undefined && !group) refuse(op, `${String(l.groupBy)} isn't a choice of the list`, 'group the rows by one of its choice fields, or leave groupBy out')
  return { one, ...(many ? { many } : {}), ...(fields.length ? { fields } : {}), ...(group ? { groupBy: group.key } : {}) }
}

const UPDATE = 'update_card_type'

// A type's fields changed by steps, each naming a field by its key (the fix plan's decision 5), so two people changing
// different fields at once both keep theirs, and only a field named in `drop` (or a choice's value named in a
// `choices` step's `drop`) loses its values.
export type FieldSteps = {
  // New fields, after the others; left out `show`, on the face while it has room.
  add?: { label: string; kind?: string; options?: string[]; show?: string }[]
  rename?: { key: string; label: string }[]
  // Deleted, with what every card held in them.
  drop?: string[]
  // A kind changed, only by a safe turn (SAFE_TURNS); long into text cuts what cards hold to TITLE_MAX.
  turn?: { key: string; kind: string }[]
  // Where it shows: a row on the card's face (at most OWN_FACE_ROWS_MAX) or only in its panel.
  place?: { key: string; show: string }[]
  // A choice's values added (after the others), taken away (with what cards held of them), or written anew
  // (`rename`: in place, and every card holding it follows, so `high` → `High` loses nothing).
  choices?: { key: string; add?: string[]; drop?: string[]; rename?: { from: string; to: string }[] }[]
  // The fields in this order; any not named keep theirs after.
  order?: string[]
}

export type UpdateCardTypeArgs = FieldSteps & {
  type: string
  name?: string
  plural?: string
  tone?: string
  icon?: string
  meaning?: string
  // Its cards hold other cards (phase 4); switched off, what each held lets go (the cards stay).
  holds?: boolean
  // Its cards are rated with a plan (D-523); switched off, each card's priority, impact and effort go.
  plan?: boolean
  // What it is for (D-523): `who`, or null for nothing. Links already drawn stay.
  role?: string | null
  // Its list inside (phase 4.2): switched on with what a row is called (`{ one }`), renamed, grouped by one of its
  // choice fields by key (`groupBy`, null for none), or switched off (`null`: every card's rows deleted with it).
  list?: { one?: string; many?: string; groupBy?: string | null } | null
  // Its list's fields, by the same steps as the type's (add, rename, drop, turn, choices, order; no place).
  listFields?: Omit<FieldSteps, 'place'>
  // The links its cards are expected to have (D-517), by the type each goes to (typeLinks.ts). Links already drawn
  // between cards stay as they are.
  links?: LinkSteps
}

// Changes a workspace's own type (card-types.md §5.3: renaming anything, a field added, placed, moved, turned or
// deleted), the cards of it following at once since they read it; what a dropped field or value held is taken off
// every card in the same step, by path. One undo step; nothing written when nothing changes.
export function updateCardType(ctx: OpCtx, args: UpdateCardTypeArgs): Plan {
  const had = (ctx.ws.cardTypes ?? []).find((t) => t.id === args.type)
  if (!had) refuse(UPDATE, `${String(args.type)} isn't a card type of this workspace`, isOwnTypeId(args.type) ? 'make it first with create_card_type' : "the Founder pack's six can't be changed; a workspace's own type's id starts with ct-")
  if ('fields' in (args as Record<string, unknown>)) refuse(UPDATE, 'fields are changed by steps, not as a list', 'name each field by its key: add, rename, drop, turn, place, choices, order')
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
  if (args.icon !== undefined) {
    if (!isTypeIcon(args.icon)) refuse(UPDATE, `${String(args.icon)} isn't one of the signs`, `one of ${TYPE_ICONS.join(', ')}`)
    if (args.icon !== (had.icon ?? 'star')) patch.icon = args.icon
  }
  if (args.meaning !== undefined) {
    const meaning = kept(args.meaning, OWN_TYPE_MEANING_MAX)
    if (meaning !== (had.meaning ?? '')) patch.meaning = meaning || DELETE
  }
  const onCards: Write[] = []
  const onLenses: Write[] = []
  if (args.holds !== undefined) {
    if (typeof args.holds !== 'boolean') refuse(UPDATE, 'holds is yes or no', 'give holds as true or false')
    if (args.holds !== (had.holds === true)) patch.holds = args.holds || DELETE
    // Switched off: each card of it lets go of what it held, in the same step (the cards it held stay where they are).
    if (!args.holds && had.holds) for (const c of ctx.ws.cards) if (c.type === had.id && c.memberIds?.length) onCards.push({ coll: 'cards', id: c.id, patch: { memberIds: DELETE, updatedAt: ctx.now } })
  }
  if (args.plan !== undefined && typeof args.plan !== 'boolean') refuse(UPDATE, 'plan is yes or no', 'give plan as true or false')
  const planned = had.plan === true
  const plan = args.plan ?? planned
  if (plan !== planned) patch.plan = plan || DELETE
  if (args.role !== undefined) {
    const role = roleGiven(UPDATE, args.role)
    if (role !== (ownTypeDef(had).role ?? null)) patch.role = role ?? DELETE
  }
  onCards.push(...listChange(ctx, had, args, patch))
  if (args.links !== undefined) {
    const known = new Set<string>([...typesInOrder(), ...(ctx.ws.cardTypes ?? [])].map((t) => t.id))
    const links = linksAfter(UPDATE, had, args.links, known)
    if (JSON.stringify(links) !== JSON.stringify(had.links ?? [])) patch.links = links.length ? links : DELETE
  }
  const stepped = STEP_NAMES.some((k) => args[k] !== undefined)
  if (stepped || plan !== planned) {
    const was = storedOf(had)
    const { fields, off, cut, now } = fieldsAfter(was, args, plan ? PLAN_KEYS : [])
    planRoom(UPDATE, plan, fields)
    // Its plan switched off goes from its cards with it, in the same write as a field's values.
    if (planned && !plan) for (const k of PLAN_KEYS) off.add(k)
    if (stepped && JSON.stringify(fields) !== JSON.stringify(had.fields ?? [])) patch.fields = fields.length ? fields : DELETE
    onCards.push(...valuesOff(ctx, had.id, off, cut, now))
    onLenses.push(...lensesFollow(ctx, had.id, now))
  }
  if (!Object.keys(patch).length) return { op: UPDATE, label: `change card type ${had.name}`, writes: [], ids: {}, meta: { kind: 'card type' } }
  const after = { ...had, ...patch } as Record<string, unknown>
  for (const [k, v] of Object.entries(patch)) if (v === DELETE) delete after[k]
  // The cards touched, each once (a row counts for its card).
  const cardOf = new Map((ctx.ws.listRows ?? []).map((r) => [r.id, r.cardId]))
  const n = new Set(onCards.map((w) => (w.coll === 'items' ? cardOf.get(w.id) : w.id))).size
  const what = patch.holds === DELETE ? 'let go of what' : onCards.some((w) => w.coll === 'items') ? 'rows changed on' : 'values off'
  return {
    op: UPDATE,
    label: `change card type ${String(after.name)}${n ? ` (${what} ${n} card${n === 1 ? '' : 's'}${patch.holds === DELETE ? ' held' : ''})` : ''}`,
    writes: [{ coll: 'cardTypes', id: had.id, patch: { ...patch, updatedAt: ctx.now } }, ...onCards, ...onLenses],
    ids: {},
    meta: { kind: 'card type' },
  }
}

const STEP_NAMES = ['add', 'rename', 'drop', 'turn', 'place', 'choices', 'order'] as const

// The type's fields as stored, read as fieldsOf reads them (a crafted entry left out), each one's place said.
function storedOf(d: CardTypeDoc): StoredField[] {
  const def = ownTypeDef(d)
  const face = new Set(def.face.rows)
  return def.fields.filter((f) => !f.plan).map((f) => ({ key: f.key, label: f.label, kind: f.kind, ...(f.options ? { options: [...f.options] } : {}), show: face.has(f.key) ? 'face' : 'panel' }))
}

// What a step's list names, each key once and of a field the type has.
function keysIn(step: string, list: unknown, have: Map<string, StoredField>, key: (x: never) => unknown = (x) => x): string[] {
  if (list === undefined) return []
  if (!Array.isArray(list)) refuse(UPDATE, `${step} is a list`, `give ${step} as a list, each naming a field by its key`)
  const keys = list.map((x) => String(key(x as never)))
  for (const [i, k] of keys.entries()) {
    if (!have.has(k)) refuse(UPDATE, `there is no field ${k}`, `name a field by its key: ${[...have.keys()].join(', ') || 'it has none'}`)
    if (keys.indexOf(k) !== i) refuse(UPDATE, `${step} names ${k} twice`, 'name each field once')
  }
  return keys
}

// What a choice's values became: each as the cards hold it → its word now, or null for one taken away. Only those that
// changed, so however many renames and drops a step has, a card's value is followed from what is stored to its end.
type ValuesNow = Map<string, Map<string, string | null>>

// The fields after the steps, the whole fields dropped (`off`), what a choice's values became (`now`) and which fields'
// values are cut to TITLE_MAX (long turned into text).
function fieldsAfter(was: StoredField[], s: FieldSteps, reserved: readonly string[] = []): { fields: StoredField[]; off: Set<string>; cut: Set<string>; now: ValuesNow } {
  const have = new Map(was.map((f) => [f.key, { ...f }]))
  const now: ValuesNow = new Map()
  const cut = new Set<string>()
  const drop = keysIn('drop', s.drop, have)
  const named = (step: string, list: unknown) => keysIn(step, list, have, (x: { key?: unknown }) => x?.key)
  for (const step of ['rename', 'turn', 'place', 'choices'] as const) {
    const twice = named(step, s[step]).find((k) => drop.includes(k))
    if (twice) refuse(UPDATE, `${twice} is dropped and changed at once`, 'drop it, or change it')
  }
  for (const r of s.rename ?? []) {
    const label = kept(r.label, OWN_TYPE_NAME_MAX)
    if (!label) refuse(UPDATE, 'a field needs a label', 'name it as it reads on the card')
    have.get(r.key)!.label = label
  }
  for (const t of s.turn ?? []) {
    const f = have.get(t.key)!
    const from = f.kind as OwnFieldKind
    if (t.kind === from) continue
    if (!(SAFE_TURNS[from] ?? []).includes(t.kind as OwnFieldKind))
      refuse(UPDATE, `${f.label} can't turn from ${from} into ${String(t.kind)}`, SAFE_TURNS[from]?.length ? `it may turn into ${SAFE_TURNS[from].join(' or ')}; else make a new field` : 'make a new field of that kind')
    f.kind = t.kind
    if (from === 'choice') delete f.options
    if (from === 'long' && t.kind === 'text') cut.add(f.key)
  }
  for (const p of s.place ?? []) {
    const show = placeOf(p.show)
    if (!show) refuse(UPDATE, `${String(p.show)} isn't where a field shows`, `one of ${FIELD_PLACES.join(', ')}`)
    have.get(p.key)!.show = show
  }
  for (const c of s.choices ?? []) {
    const f = have.get(c.key)!
    if (f.kind !== 'choice') refuse(UPDATE, `${f.label} isn't a choice`, 'only a choice has values to add or take away')
    // Written anew first, in place: the cards holding it follow (valuesOff), each from the word they hold.
    const became = new Map<string, string | null>((f.options ?? []).map((o) => [o, o]))
    const follow = (was: string, is: string | null) => [...became].forEach(([o, w]) => w === was && became.set(o, is))
    for (const rn of Array.isArray(c.rename) ? c.rename : []) {
      const at = (f.options ?? []).findIndex((x) => norm(x) === norm(String(rn?.from ?? '')))
      if (at < 0) refuse(UPDATE, `"${String(rn?.from)}" isn't one of ${f.label}'s values`, `its values: ${(f.options ?? []).join(', ')}`)
      const to = kept(rn.to, OWN_TYPE_OPTION_MAX)
      if (!to) refuse(UPDATE, `a value of ${f.label} needs a word`, 'take it away with drop instead')
      const from = f.options![at]
      if (to === from) continue
      f.options = f.options!.map((x, i) => (i === at ? to : x))
      follow(from, to)
    }
    const off = choicesGiven(UPDATE, f.label, c.drop)
    const on = choicesGiven(UPDATE, f.label, c.add)
    const missing = off.find((o) => !(f.options ?? []).some((x) => norm(x) === norm(o)))
    if (missing) refuse(UPDATE, `"${missing}" isn't one of ${f.label}'s values`, `its values: ${(f.options ?? []).join(', ')}`)
    const left = (f.options ?? []).filter((x) => !off.some((o) => norm(o) === norm(x)))
    for (const o of f.options ?? []) if (!left.includes(o)) follow(o, null)
    f.options = choicesGiven(UPDATE, f.label, [...left, ...on])
    now.set(f.key, new Map([...became].filter(([o, w]) => o !== w)))
  }
  for (const k of drop) {
    have.delete(k)
    cut.delete(k)
  }
  // The order: those named first as named, the rest after as they were.
  const order = s.order === undefined ? [] : keysIn('order', s.order, new Map([...have].filter(([k]) => !drop.includes(k))))
  const fields = [...order.map((k) => have.get(k)!), ...[...have.values()].filter((f) => !order.includes(f.key))]
  const added = Array.isArray(s.add) ? s.add : s.add === undefined ? [] : refuse(UPDATE, 'add is a list', 'give add as a list of new fields')
  const taken = [...reserved, ...was.map((f) => f.key)]
  for (const a of added) {
    const label = kept(a?.label, OWN_TYPE_NAME_MAX)
    if (!label) refuse(UPDATE, 'a field needs a label', 'name it as it reads on the card')
    const kind = kindOf(a.kind)
    const options = kind === 'choice' ? choicesGiven(UPDATE, label, a.options) : undefined
    const key = fieldKeyFor(label, taken)
    taken.push(key)
    const show = placeOf(a.show) ?? (faceCount(fields) < OWN_FACE_ROWS_MAX ? 'face' : 'panel')
    fields.push({ key, label, kind, ...(options ? { options } : {}), show })
  }
  labelsOnce(UPDATE, fields)
  faceRoom(UPDATE, fields)
  return { fields, off: new Set(drop), cut, now }
}

// What changes in a card's or a row's `values` after the steps, by path: a dropped field's or a taken away choice's value
// off, a renamed one its new word, a long one turned into text cut to TITLE_MAX.
function valuesAfter(values: Record<string, unknown>, off: Set<string>, cut: Set<string>, now: ValuesNow): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(values)) {
    const to = now.get(k)?.get(String(v))
    if (off.has(k) || to === null) out[`values.${k}`] = DELETE
    else if (to !== undefined) out[`values.${k}`] = to
    else if (cut.has(k) && typeof v === 'string' && v.length > TITLE_MAX) out[`values.${k}`] = v.slice(0, TITLE_MAX)
  }
  return out
}

// A type's list changed (phase 4.2): switched on or off, renamed, grouped, its fields by steps; what its rows held of a
// dropped field or value taken off them in the same step, every row of the type's cards deleted when it is switched off.
function listChange(ctx: OpCtx, had: CardTypeDoc, args: UpdateCardTypeArgs, patch: Record<string, unknown>): Write[] {
  if (args.list === undefined && args.listFields === undefined) return []
  const ofType = new Set(ctx.ws.cards.filter((c) => c.type === had.id).map((c) => c.id))
  const rows = (ctx.ws.listRows ?? []).filter((r) => ofType.has(r.cardId))
  const was = had.list && listOf(had) ? had.list : undefined
  if (args.list === null) {
    if (!was) return []
    patch.list = DELETE
    return rowsGone(ctx, rows)
  }
  if (!was && !args.list?.one) refuse(UPDATE, `${had.name} has no list yet`, 'switch one on with list: { one: "what a row is called" }')
  const read = was ? listOf(had)! : undefined
  const next: StoredList = { one: read?.one ?? '', ...(was?.many ? { many: was.many } : {}), ...(read?.fields.length ? { fields: read.fields.map((f) => ({ key: f.key, label: f.label, kind: f.kind, ...(f.options ? { options: [...f.options] } : {}) })) } : {}), ...(read?.groupBy ? { groupBy: read.groupBy } : {}) }
  if (args.list?.one !== undefined) {
    const one = kept(args.list.one, OWN_TYPE_NAME_MAX)
    if (!one) refuse(UPDATE, "a list needs a name for one of its rows", 'say what a row is called: "product"')
    next.one = one
  }
  if (args.list?.many !== undefined) {
    const many = kept(args.list.many, OWN_TYPE_NAME_MAX)
    if (many) next.many = many
    else delete next.many
  }
  const out: Write[] = []
  if (args.listFields) {
    if ('place' in args.listFields) refuse(UPDATE, "a list's fields show whole in its rows", 'leave place out of listFields')
    const { fields, off, cut, now } = fieldsAfter((next.fields ?? []).map((f) => ({ ...f, show: 'panel' })), args.listFields, [ROW_NAME])
    if (fields.length > OWN_LIST_FIELDS_MAX) refuse(UPDATE, `a list's rows have at most ${OWN_LIST_FIELDS_MAX} fields besides their name`, 'keep the ones that matter')
    const plain = fields.map(({ show: _show, ...f }) => f)
    if (plain.length) next.fields = plain
    else delete next.fields
    for (const r of rows) {
      const p = valuesAfter(r.values, off, cut, now)
      if (Object.keys(p).length) out.push({ coll: 'items', id: r.id, patch: { ...p, updatedAt: ctx.now } })
    }
  }
  if (args.list?.groupBy !== undefined) {
    if (args.list.groupBy === null) delete next.groupBy
    else {
      const f = (next.fields ?? []).find((x) => x.key === args.list!.groupBy)
      if (!f || f.kind !== 'choice') refuse(UPDATE, `${String(args.list.groupBy)} isn't a choice of the list`, 'group the rows by one of its choice fields, by its key')
      next.groupBy = f.key
    }
  }
  // A group by a field that went, or that is no choice any more, goes too.
  if (next.groupBy && !(next.fields ?? []).some((f) => f.key === next.groupBy && f.kind === 'choice')) delete next.groupBy
  if (JSON.stringify(next) !== JSON.stringify(had.list ?? null)) patch.list = next
  return out
}

// On each card of the type: a dropped field's value, or a dropped choice value, taken off by its path; a long value
// turned into text cut to TITLE_MAX. The rest of `values` untouched, so another person's change beside it stays.
function valuesOff(ctx: OpCtx, type: string, off: Set<string>, cut: Set<string>, now: ValuesNow): Write[] {
  if (!off.size && !cut.size && !now.size) return []
  return ctx.ws.cards.flatMap((c): Write[] => {
    if (c.type !== type || !c.values) return []
    const patch = valuesAfter(c.values, off, cut, now)
    return Object.keys(patch).length ? [{ coll: 'cards', id: c.id, patch: { ...patch, updatedAt: ctx.now } }] : []
  })
}

// A choice's value written anew is followed where tables and decks name it (phase 8): their rules on it, and a deck's
// box names on its columns or rows. One taken away stays named there: it matches nothing, as before.
function lensesFollow(ctx: OpCtx, type: string, now: ValuesNow): Write[] {
  const to = (field: string | undefined, v: string) => (isOwnRef(field) && field.startsWith(`${type}:`) ? (now.get(field.slice(type.length + 1))?.get(v) ?? v) : v)
  const ruled = (s: Source): Source => ({ ...s, rules: s.rules.map((r) => ({ ...r, values: r.values.map((v) => to(r.field, v)) })) })
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
  return ctx.ws.pieces.flatMap((p): Write[] => {
    const patch: Record<string, unknown> = {}
    const t = p.table
    if (t && !same(ruled(t.rows), t.rows)) patch['table.rows'] = ruled(t.rows)
    const k = p.kanban
    if (k?.source && !same(ruled(k.source), k.source)) patch['kanban.source'] = ruled(k.source)
    const names = k?.names?.map((n) => ({ ...n, col: to(k.colField, n.col), row: to(k.rowField, n.row) }))
    if (names && !same(names, k!.names)) patch['kanban.names'] = names
    return Object.keys(patch).length ? [{ coll: 'pieces', id: p.id, patch: { ...patch, updatedAt: ctx.now } }] : []
  })
}

const DROP = 'delete_card_type'

// Deletes a workspace's own type that no card is of (§5.3); one with cards is refused with how many, to be changed or
// deleted first. One undo step.
export function deleteCardType(ctx: OpCtx, args: { type: string }): Plan {
  const had = (ctx.ws.cardTypes ?? []).find((t) => t.id === args.type)
  if (!had) refuse(DROP, `${String(args.type)} isn't a card type of this workspace`, "the Founder pack's six stay; a workspace's own type's id starts with ct-")
  const n = ctx.ws.cards.filter((c) => c.type === had.id).length
  if (n) refuse(DROP, `${n} card${n === 1 ? ' is' : 's are'} ${had.name}`, 'delete them first, or give them another type')
  // The other types' links to it go with it, so undo brings both back.
  const others: Write[] = linksWithout(ctx.ws.cardTypes ?? [], had.id).map((o) => ({ coll: 'cardTypes', id: o.id, patch: { links: o.links.length ? o.links : DELETE, updatedAt: ctx.now } }))
  return { op: DROP, label: `delete card type ${had.name}`, writes: [{ coll: 'cardTypes', id: had.id, del: true }, ...others], ids: {}, meta: { kind: 'card type' } }
}

// A workspace's own type's fields as given (by label or key) read into `values.<key>` changes: a value as its field
// holds it, or DELETE for one cleared ('' or null). A field the type hasn't, a label two fields share, a number that
// isn't one or a value a choice hasn't, refused with why.
export function ownValues(op: string, def: Pick<CardTypeDef, 'name' | 'fields'>, given: Record<string, unknown>): Record<string, string | number | Delete> {
  const byKey = new Map(def.fields.map((x) => [x.key, x]))
  const byLabel = new Map<string, TypeField | null>()
  for (const x of def.fields) byLabel.set(norm(x.label), byLabel.has(norm(x.label)) ? null : x)
  const out: Record<string, string | number | Delete> = {}
  for (const [k, v] of Object.entries(given)) {
    const field = byKey.get(k) ?? byLabel.get(norm(k))
    if (field === null) refuse(op, `${def.name} has two fields called "${k}"`, `name it by its key: ${def.fields.filter((x) => norm(x.label) === norm(k)).map((x) => x.key).join(' or ')}`)
    if (!field) refuse(op, `${def.name} has no field "${k}"`, def.fields.length ? `its fields: ${def.fields.map((x) => x.label).join(', ')}; anything else goes in notes` : 'it has no fields: put it in notes')
    if (v === null || v === undefined || (typeof v === 'string' && !v.trim())) {
      out[field.key] = DELETE
      continue
    }
    if (field.kind === 'number') {
      const n = readNumber(v)
      if (n === null) refuse(op, `"${String(v)}" isn't a number for ${field.label}`, 'one number, as 1200 or 1,5 (1,000 or 1.500 could be either: write 1000 or 1.0); leave it empty to clear it; words go in a text field or the notes')
      out[field.key] = n
    } else if (field.kind === 'choice') {
      const pick = field.options?.find((o) => norm(o) === norm(String(v)))
      if (!pick) refuse(op, `"${String(v)}" isn't one of ${def.name}'s ${field.label}`, `one of: ${(field.options ?? []).join(', ')}`)
      out[field.key] = pick
    } else out[field.key] = String(v).slice(0, field.kind === 'long' ? LONG_TEXT_MAX : TITLE_MAX)
  }
  return out
}

// The type of a card of a workspace's own type, or a refusal.
function ownDef(op: string, type: AnyType): CardTypeDef {
  const def = isOwnTypeId(type) ? findType(type) : undefined
  if (!def) refuse(op, `${String(type)} isn't a card type here`, 'make it first with create_card_type, or use a type the workspace has')
  return def
}

// What's given for a card beside its title: notes, tags, and the type's fields (named in `fields` or `values`).
function givenOf(fields: Record<string, unknown> | undefined, values: Record<string, unknown> | undefined) {
  const f = fields ?? {}
  const other = Object.keys(f).filter((k) => !['notes', 'tags', 'title', 'name', 'memberIds'].includes(k))
  return { f, values: { ...Object.fromEntries(other.map((k) => [k, f[k]])), ...(values ?? {}) } }
}
// What a card of a type that holds cards holds (phase 4): ids, at most PACKAGE_MEMBERS_MAX, each once; null or [] lets
// go of them all. A type that holds none refuses it.
function membersOf(op: string, def: CardTypeDef, f: Record<string, unknown>, patch: boolean): Record<string, unknown> {
  if (!('memberIds' in f)) return {}
  if (!def.abilities.holds) refuse(op, `a ${def.name} holds no cards`, `switch on "holds cards" for ${def.name} first (update_card_type holds: true)`)
  const ids = f.memberIds == null ? [] : Array.isArray(f.memberIds) ? [...new Set(f.memberIds.map(String))] : refuse(op, 'memberIds is a list of card ids', 'give the ids of the cards it holds')
  if (ids.length > PACKAGE_MEMBERS_MAX) refuse(op, `a ${def.name} holds at most ${PACKAGE_MEMBERS_MAX} cards`, 'hold fewer')
  return ids.length ? { memberIds: ids } : patch ? { memberIds: DELETE } : {}
}

const notesTags = (f: Record<string, unknown>) => ({
  ...(typeof f.notes === 'string' && f.notes.trim() ? { body: f.notes.slice(0, LONG_TEXT_MAX) } : {}),
  ...(Array.isArray(f.tags) ? { tags: f.tags.map((t) => kept(t, TAG_MAX)).filter(Boolean).slice(0, TAGS_MAX) } : {}),
})

// A new card of a workspace's own type: its type, notes, tags and its fields in `values`, each field named by its
// label or its key.
export function ownCardSet(op: string, type: AnyType, fields: Record<string, unknown> | undefined, values: Record<string, unknown> | undefined): Record<string, unknown> {
  const def = ownDef(op, type)
  const g = givenOf(fields, values)
  const kept_ = Object.fromEntries(Object.entries(ownValues(op, def, g.values)).filter(([, v]) => !isDelete(v)))
  return { type, ...notesTags(g.f), ...membersOf(op, def, g.f, false), ...(Object.keys(kept_).length ? { values: kept_ } : {}) }
}

// A change to a card of a workspace's own type: its notes and tags, each field by its own path (`values.<key>`, DELETE
// for one cleared), as the six's are, so two people changing two fields of one card both keep theirs.
export function ownCardPatch(op: string, type: AnyType, fields: Record<string, unknown> | undefined, values: Record<string, unknown> | undefined): Record<string, unknown> {
  const def = ownDef(op, type)
  const g = givenOf(fields, values)
  return { ...notesTags(g.f), ...membersOf(op, def, g.f, true), ...Object.fromEntries(Object.entries(ownValues(op, def, g.values)).map(([k, v]) => [`values.${k}`, v])) }
}
