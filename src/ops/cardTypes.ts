// A workspace's own card types as ops (D-502, docs/specs/card-types.md §7.2's first slice): `create_card_type` makes
// one (a `cardTypes/` doc); what a card of one is written with is ownCards.ts'. A card of it later in the same batch is built on the projection, whose types hold it (registry.ts' build);
// nothing here writes the registry. Pure: no Firebase.
import { isSixId, ownOnly, sixDocs } from '../model/packs/founder'
import { isMeaning, MEANINGS, stageOf, storedStage, type Meaning, type StoredStage } from '../model/stage'
import { COUNT_OVER, COUNT_WHAT, countFault, countsOf, type CountSpec } from '../model/counts'
import { typesInOrder, type CardTypeDef } from '../model/cardTypes'
import { FACE_LOOKS, looksFor, type FaceLook } from '../model/faceLooks'
import { fieldKeyFor, pickedFrom, storedGroups, FIELD_PLACES, fieldsMax, isOwnTypeId, isTypeIcon, listOf, TYPE_ICONS, ownTypeDef, OWN_FIELD_KINDS, OWN_ROLES, OWN_TONES, TESTED_ROLES, givenFields, planKeysOf, planOnFace, PLAN_KEYS, storedPlan, matchedListOf, ROW_NAME, SAFE_TURNS, typeIdFor, type CardTypeDoc, type FieldPlace, type StoredPlan, type LinkSteps, type OwnFieldKind, type StoredField, type HeldField, type StoredList } from '../model/ownTypes'
import { OWN_COUNTS_MAX, OWN_FACE_FOOT_MAX, OWN_FACE_ROWS_MAX, OWN_TYPE_MEANING_MAX, OWN_TYPE_NAME_MAX, OWN_TYPE_OPTION_MAX, OWN_TYPE_OPTIONS_MAX, OWN_TYPES_MAX, OWN_LIST_FIELDS_MAX, TITLE_MAX } from '../model/limits'
import { kept, norm } from '../model/words'
import { isOwnRef } from '../model/cardFields'
import type { Source } from '../model/source'
import { DELETE, isDelete, type OpCtx, type Plan, type Write } from './types'
import { handleOf, refuse } from './util'
import { linksAfter, linksWithout } from './typeLinks'
import { criterionCascade, rowsGone } from './lens'

const OP = 'create_card_type'

export type CreateCardTypeArgs = {
  name: string
  plural?: string
  tone?: string
  // Its sign on its small card in the `+` menu (TYPE_ICONS); none: a star.
  icon?: string
  meaning?: string
  fields?: { label: string; kind?: string; options?: string[]; show?: string; group?: string; look?: string }[]
  // Its cards are 12 grid steps wide, not 8 (D-538 step 1.5).
  wide?: boolean
  // Its cards hold other cards, as a package does (phase 4).
  holds?: boolean
  // Its cards list what they are judged on (D-538), as a feature's must-haves.
  judged?: boolean
  // Its cards have parts of their own type (D-536 step 4): `part of` links, folded inside.
  parts?: boolean
  // Its cards are rated by priority, impact and effort, for decks and priorities (D-523).
  plan?: boolean | string[]
  // Its cards are tested: a status, evidence for and against (D-525).
  tested?: boolean
  // What it is like (D-525): `who` a customer, `pain` a problem, `rival` a competitor, `bet` an idea.
  role?: string
  // A list inside its cards (phase 4.2): what a row is called, its fields besides its name, the choice it's grouped by
  // (by label).
  list?: { one: string; many?: string; fields?: { label: string; kind?: string; options?: string[] }[]; groupBy?: string; compares?: string }
  // The types its cards link to (D-517).
  links?: LinkSteps['set']
  // Where its cards are (D-536): one of its choice fields by its label, and what each value means.
  stage?: { field: string; means?: Record<string, string> }
  // What its cards count (D-536), as update_card_type takes them.
  counts?: CountSpec[]
  handle?: string
  // A person making one in the card types window names it first and says what it means after; the agent always says.
  meaningLater?: boolean
}

const placeOf = (v: unknown): FieldPlace | undefined => ((FIELD_PLACES as readonly string[]).includes(String(v)) ? (v as FieldPlace) : undefined)
// The fields on the face as rows; a stage by the badge (D-536, `badge`) isn't one.
const faceCount = (fields: StoredField[], badge?: string) => fields.filter((f) => f.show === 'face' && f.key !== badge).length
// A field's group as given (D-538): within OWN_TYPE_NAME_MAX, spelt as one of the others' already is (`contact` joins
// `Contact`), none when blank.
const groupGiven = (v: unknown, others: readonly { group?: string }[]): string | undefined => {
  const g = kept(v, OWN_TYPE_NAME_MAX)
  return g ? (others.find((f) => f.group && norm(f.group) === norm(g))?.group ?? g) : undefined
}
const kindOf = (v: unknown): OwnFieldKind => ((OWN_FIELD_KINDS as readonly string[]).includes(String(v)) ? (v as OwnFieldKind) : 'text')
// A field's values to pick from as given: a choice's always (D-499), several values' only when some are given (D-538:
// none, they're typed freely, as regions are).
const valuesGiven = (op: string, label: string, kind: OwnFieldKind, v: unknown): string[] | undefined => {
  if (!pickedFrom(kind)) return undefined
  const list = choicesGiven(op, label, v)
  return kind === 'choice' || list.length ? list : undefined
}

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

// Where a place is, in words (D-538 step 1.5).
const PLACE_WORDS: Record<string, string> = { head: 'by the badge', face: 'on the face', foot: 'at the foot', panel: 'in the panel' }
// What its plan puts at the foot (D-523): impact and effort, and its priority beside a status.
const planFoot = (can?: Given) => (can ? planOnFace(can.plan, can.tested).foot.length : 0)

// The face has room for what is said to show there (D-538 step 1.5): one field by the badge, when nothing it is given
// stands there and its kind can; OWN_FACE_ROWS_MAX rows; OWN_FACE_FOOT_MAX small facts at the foot with its plan's; each
// look one that fits its kind there (looksFor). A field said by the badge takes the stage's place (`badge`).
function faceRoom(op: string, fields: HeldField[], badge?: string, can?: Given) {
  const heads = fields.filter((f) => f.show === 'head')
  if (faceCount(fields, heads.length ? undefined : badge) > OWN_FACE_ROWS_MAX) refuse(op, `a card's face shows at most ${OWN_FACE_ROWS_MAX} fields`, 'show the others in its panel')
  if (heads.length > 1) refuse(op, 'only one field stands by the badge', 'show the others on the face, at its foot or in its panel')
  if (heads.length && (can?.tested || planOnFace(can?.plan, false).head)) refuse(op, `${heads[0].label} can't stand by the badge`, `its ${can?.tested ? 'status' : 'priority'} stands there; show it on the face or at its foot`)
  for (const f of heads) if (!looksFor(f.kind, 'head').length) refuse(op, `${f.label} is too long to stand by the badge`, 'show it on the face')
  const room = OWN_FACE_FOOT_MAX - planFoot(can)
  if (fields.filter((f) => f.show === 'foot').length > room) refuse(op, `a card's foot shows at most ${room} fields${can?.plan ? ' beside its plan' : ''}`, 'show the others on the face or in its panel')
  for (const f of fields) {
    const fits = looksFor(f.kind, f.show ?? 'panel')
    if (f.look && !fits.includes(f.look)) refuse(op, `${f.label} can't look like a ${f.look} ${PLACE_WORDS[f.show ?? 'panel']}`, fits.length ? `there it looks like a ${fits.join(', a ')}` : 'show it on the face to give it a look')
  }
}
// A look as given (D-538 step 1.5): one of FACE_LOOKS, null or '' none (its place's first).
const lookGiven = (op: string, v: unknown): FaceLook | undefined => {
  if (v === undefined || v === null || v === '') return undefined
  if (!(FACE_LOOKS as readonly unknown[]).includes(v)) refuse(op, `${String(v)} isn't a look`, `one of ${FACE_LOOKS.join(', ')}`)
  return v as FaceLook
}
// Fields as stored with the face's map (D-538 step 1.5): their groups and looks taken off them, `wide` beside the looks.
function asStored(fields: readonly HeldField[], wide: boolean): Pick<CardTypeDoc, 'fields' | 'groups' | 'face'> {
  const { looks, ...rest } = storedGroups(fields)
  const face = { ...(looks ? { looks } : {}), ...(wide ? { wide: true } : {}) }
  return { ...(rest.fields.length ? rest : {}), ...(Object.keys(face).length ? { face } : {}) }
}

// Where every field shows, said: as given, and one not said on the face while it has room, else in the panel.
// Written so, a later change to one never moves another (faceRows reads a type with none said as its first ones).
function placed(fields: HeldField[]): HeldField[] {
  let room = OWN_FACE_ROWS_MAX - faceCount(fields)
  return fields.map((f) => ({ ...f, show: f.show ?? (room-- > 0 ? 'face' : 'panel') }))
}

// The fields a type may have beside those it is given (a plan's three, D-523; a status, D-525): none by their names, and
// room for them in what a card's `values` hold.
type Given = { plan: StoredPlan | false; tested: boolean }
// A plan as given (D-538 phase 4): yes, no, or the fields it chose of priority, impact and effort.
function planGiven(op: string, v: unknown): StoredPlan | false {
  if (v === undefined || v === false) return false
  if (v === true) return true
  const keys = Array.isArray(v) && v.every((k) => PLAN_KEYS.includes(String(k))) ? storedPlan(v) : undefined
  if (!keys) refuse(op, `${JSON.stringify(v)} isn't a plan`, `true for all of ${PLAN_KEYS.join(', ')}, or a list of some of them`)
  return keys
}
// Whether something it is given stands by the badge: a status, or its plan's priority.
const badgeTaken = (can: Given) => can.tested || !!planOnFace(can.plan, false).head
function givenRoom(op: string, can: Given, fields: StoredField[]) {
  const given = givenFields(can)
  const words = given.map((p) => p.label).join(', ')
  const max = fieldsMax(can)
  if (fields.length > max) refuse(op, `a card type has at most ${max} fields${given.length ? ` beside its ${words}` : ''}`, 'keep the ones that matter')
  const same = fields.find((f) => given.some((p) => p.key === f.key || norm(p.label) === norm(f.label)))
  if (same) refuse(op, `its field ${same.label} stands where its ${words} ${given.length === 1 ? 'goes' : 'go'}`, 'delete that field first; what its cards held in it goes too')
}

// The agent adding a plan's fields by hand (two or more of priority, impact, effort): they would look like a plan and no
// priorities deck would read them. A person may still make fields of those names.
function planByHand(ctx: OpCtx, op: string, can: Given, added: { label?: unknown }[]) {
  if (!ctx.actor.agent || planKeysOf(can.plan).length) return
  const theirs = givenFields({ plan: true }).filter((p) => added.some((f) => norm(kept(f?.label, OWN_TYPE_NAME_MAX)) === norm(p.label)))
  if (theirs.length > 1) refuse(op, `${theirs.map((p) => p.label).join(', ')} as fields of its own are read by no priorities deck`, "give plan: true instead: its cards are then rated as features are (a card's fields.priority P1|P2|P3, impact low|medium|high, effort S|M|L)")
}

// What a type is like, as given: one of OWN_ROLES, or null (nothing).
function roleGiven(op: string, v: unknown): string | null {
  if (v === null || (OWN_ROLES as readonly unknown[]).includes(v)) return v as string | null
  refuse(op, `${String(v)} isn't something a type can be like`, `${OWN_ROLES.join(', ')}, or null`)
}

export function createCardType(ctx: OpCtx, args: CreateCardTypeArgs): Plan {
  const name = kept(args.name, OWN_TYPE_NAME_MAX)
  if (!name) refuse(OP, 'a card type needs a name', `name it in a word or two (≤ ${OWN_TYPE_NAME_MAX} characters), as one card is called: "Partner"`)
  const meaning = kept(args.meaning, OWN_TYPE_MEANING_MAX)
  if (!meaning && !args.meaningLater) refuse(OP, 'a card type needs its meaning', 'say in one or two sentences what one is and when to make one')
  // The workspace's as it stands in this batch (a type only previewed and dropped is not one), and the pack's: only a
  // name is ever taken, never an id (decision 2; a renamed type's id is passed by `-2`).
  const mine = ownOnly(ctx.ws.cardTypes ?? [])
  const here = [...typesInOrder(), ...mine.map(ownTypeDef)]
  const same = here.find((t) => norm(t.name) === norm(name) || norm(t.plural) === norm(name))
  if (same) refuse(OP, `there is already a card type "${same.name}" (${same.id})`, `use it: create_card with type ${same.id}`)
  if (mine.length >= OWN_TYPES_MAX) refuse(OP, `a workspace holds at most ${OWN_TYPES_MAX} card types of its own`, 'use one that is there')
  const id = typeIdFor(name, mine.map((t) => t.id))
  const tone = (OWN_TONES as readonly string[]).includes(String(args.tone)) ? String(args.tone) : OWN_TONES[mine.length % OWN_TONES.length]
  const given = Array.isArray(args.fields) ? args.fields : []
  const role = args.role === undefined ? null : roleGiven(OP, args.role)
  // Made like a problem or an idea, it is tested too, unless told not to be (D-525).
  const can: Given = { plan: planGiven(OP, args.plan), tested: args.tested ?? TESTED_ROLES.includes(role ?? '') }
  planByHand(ctx, OP, can, given)
  const keys: string[] = []
  const grouped: { group?: string }[] = []
  const fields = placed(
    given.flatMap((f) => {
      const label = kept(f?.label, OWN_TYPE_NAME_MAX)
      if (!label) return []
      const kind = kindOf(f.kind)
      const options = valuesGiven(OP, label, kind, f.options)
      const show = placeOf(f.show)
      const group = groupGiven(f.group, grouped)
      const look = lookGiven(OP, f.look)
      grouped.push({ group })
      const key = fieldKeyFor(label, keys)
      keys.push(key)
      return [{ key, label, kind, ...(options ? { options } : {}), ...(show ? { show } : {}), ...(group ? { group } : {}), ...(look ? { look } : {}) }]
    }),
  )
  givenRoom(OP, can, fields)
  labelsOnce(OP, fields)
  // Its stage named by its field's label (D-536), checked as a change is; by the badge it takes no row's room.
  const stageField = args.stage === undefined ? undefined : fields.find((f) => norm(f.label) === norm(String(args.stage?.field ?? '')))
  if (args.stage !== undefined && !stageField) refuse(OP, `${String(args.stage?.field)} isn't one of its fields`, 'name its stage by one of its choice fields\' labels')
  if (args.wide !== undefined && typeof args.wide !== 'boolean') refuse(OP, 'wide is yes or no', 'give wide as true or false')
  faceRoom(OP, fields, stageField && !badgeTaken(can) ? stageField.key : undefined, can)
  const doc: CardTypeDoc = {
    id,
    name,
    ...(kept(args.plural, OWN_TYPE_NAME_MAX) ? { plural: kept(args.plural, OWN_TYPE_NAME_MAX) } : {}),
    tone,
    ...(isTypeIcon(args.icon) ? { icon: args.icon } : {}),
    ...(meaning ? { meaning } : {}),
    ...asStored(fields, args.wide === true),
    ...(args.holds === true ? { holds: true } : {}),
    ...(args.judged === true ? { judged: true } : {}),
    ...(args.parts === true ? { parts: true } : {}),
    ...(can.plan ? { plan: can.plan } : {}),
    ...(can.tested ? { tested: true } : {}),
    ...(role ? { role } : {}),
    ...(args.list ? { list: { ...newList(OP, args.list), ...comparedWith(OP, args.list.compares, here, id) } } : {}),
    createdAt: ctx.now,
    createdBy: ctx.actor.uid,
  }
  if (stageField) {
    const stage = stageAfter(OP, doc, { key: stageField.key, means: args.stage?.means }, fields)
    if (stage) doc.stage = stage
  }
  if (args.counts !== undefined) {
    const counts = countsAfter(OP, ctx, doc, args.counts)
    if (counts.length) doc.counts = counts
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
    if (kind === 'choices') refuse(op, `a ${l.one ?? 'row'} holds one value a field, so ${label} can't hold several`, 'make it a choice, or put the rows\' words in text')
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

// What a list is compared with (D-538): a type there, the pack's or the workspace's own, by its id or its name; never its
// own type (its rows would match its own cards: parts do that).
function comparedWith(op: string, v: unknown, here: readonly { id: string; name: string; plural: string }[], self: string): { compares?: string } {
  if (v === undefined || v === null || v === '') return {}
  const t = here.find((x) => x.id === v) ?? here.find((x) => norm(x.name) === norm(String(v)) || norm(x.plural) === norm(String(v)))
  if (!t) refuse(op, `there is no card type ${String(v)} to compare with`, `one of ${here.filter((x) => x.id !== self).map((x) => x.id).join(', ')}`)
  if (t.id === self) refuse(op, "a list can't be compared with its own type", 'name another type; a card made of its own kind has parts')
  return { compares: t.id }
}

const UPDATE = 'update_card_type'

// A type's fields changed by steps, each naming a field by its key (the fix plan's decision 5), so two people changing
// different fields at once both keep theirs, and only a field named in `drop` (or a choice's value named in a
// `choices` step's `drop`) loses its values.
export type FieldSteps = {
  // New fields, after the others; left out `show`, on the face while it has room.
  add?: { label: string; kind?: string; options?: string[]; show?: string; group?: string; look?: string; key?: string }[]
  rename?: { key: string; label: string }[]
  // Deleted, with what every card held in them.
  drop?: string[]
  // A kind changed, only by a safe turn (SAFE_TURNS); long into text cuts what cards hold to TITLE_MAX.
  turn?: { key: string; kind: string }[]
  // Where it shows (D-538 step 1.5): by the badge (`head`, one), a row on the card's face (at most OWN_FACE_ROWS_MAX), a
  // small fact at its foot (at most OWN_FACE_FOOT_MAX with its plan's) or only in its panel; and how it looks there
  // (looksFor; left out, its look kept where it still fits; null, its place's first).
  place?: { key: string; show?: string; look?: string | null }[]
  // The head it stands under in the panel (D-538); null or '', none (under `details`).
  group?: { key: string; group: string | null }[]
  // A choice's values added (after the others), taken away (with what cards held of them), or written anew
  // (`rename`: in place, and every card holding it follows, so `high` → `High` loses nothing).
  choices?: { key: string; add?: string[]; drop?: string[]; rename?: { from: string; to: string }[]; order?: string[] }[]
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
  // Its cards list what they are judged on (D-538), as a feature's must-haves.
  judged?: boolean
  // Its cards are 12 grid steps wide, not 8 (D-538 step 1.5).
  wide?: boolean
  // Its cards have parts (D-536 step 4); switched off, the `part of` links stay as links, no longer folded inside.
  parts?: boolean
  // Its cards are rated with a plan (D-523); switched off, each card's priority, impact and effort go.
  plan?: boolean | string[]
  // Its cards are tested (D-525); switched off, each card's status and evidence go.
  tested?: boolean
  // What it is for (D-523): `who`, or null for nothing. Links already drawn stay.
  role?: string | null
  // Its list inside (phase 4.2): switched on with what a row is called (`{ one }`), renamed, grouped by one of its
  // choice fields by key (`groupBy`, null for none), or switched off (`null`: every card's rows deleted with it).
  list?: { one?: string; many?: string; groupBy?: string | null; compares?: string | null } | null
  // Its list's fields, by the same steps as the type's (add, rename, drop, turn, choices, order; no place).
  listFields?: Omit<FieldSteps, 'place'>
  // The links its cards are expected to have (D-517), by the type each goes to (typeLinks.ts). Links already drawn
  // between cards stay as they are.
  links?: LinkSteps
  // Where its cards are (D-536): one of its choice fields by key, and what each of its values means (todo, going, done,
  // stopped; a value not said means what its place does); null, none.
  stage?: { key: string; means?: Record<string, string> } | null
  // What its cards' faces count (D-536, counts.ts): the whole list, at most three; [] or null, none.
  counts?: CountSpec[] | null
}

// Changes a workspace's own type (card-types.md §5.3: renaming anything, a field added, placed, moved, turned or
// deleted), the cards of it following at once since they read it; what a dropped field or value held is taken off
// every card in the same step, by path. One undo step; nothing written when nothing changes.
// What one of the six may change for now (step 4.3b).
const SIX_CHANGES: readonly string[] = ['type', 'handle', 'name', 'plural', 'tone', 'icon', 'meaning', 'wide']
// One of the six written whole, as installing writes it, with its change.
function sixWhole(ctx: OpCtx, after: Record<string, unknown>): Write {
  const { id, ...doc } = after
  return { coll: 'cardTypes', id: String(id), set: { ...doc, bundle: 'founder', createdAt: ctx.now, createdBy: ctx.actor.uid, updatedAt: ctx.now } }
}

export function updateCardType(ctx: OpCtx, args: UpdateCardTypeArgs): Plan {
  // One of Test an idea's six (D-538 phase 4 step 4.3b): its words and look only, until step 4.5; one the workspace
  // hasn't written yet (a workspace not moved) is written whole from its file on its first change.
  const stored = (ctx.ws.cardTypes ?? []).find((t) => t.id === args.type)
  const six = isSixId(args.type)
  const had = stored ?? (six ? sixDocs().find((d) => d.id === args.type) : undefined)
  if (six && had) {
    const later = Object.keys(args).filter((k) => !SIX_CHANGES.includes(k))
    if (later.length) refuse(UPDATE, `${had.name} is one of Test an idea's six: only its words and look change for now (not ${later.join(', ')})`, 'change its name, plural, meaning, colour, sign or wide cards')
  }
  if (!had) refuse(UPDATE, `${String(args.type)} isn't a card type of this workspace`, isOwnTypeId(args.type) ? 'make it first with create_card_type' : "a workspace's own type's id starts with ct-")
  if ('fields' in (args as Record<string, unknown>)) refuse(UPDATE, 'fields are changed by steps, not as a list', 'name each field by its key: add, rename, drop, turn, place, choices, order')
  const patch: Record<string, unknown> = {}
  if (args.name !== undefined) {
    const name = kept(args.name, OWN_TYPE_NAME_MAX)
    if (!name) refuse(UPDATE, 'a card type needs a name', 'name it in a word or two')
    const others = [...typesInOrder().filter((t) => t.id !== had.id), ...ownOnly(ctx.ws.cardTypes ?? []).filter((t) => t.id !== had.id).map(ownTypeDef)]
    const same = others.find((t) => norm(t.name) === norm(name) || norm(t.plural) === norm(name))
    if (same) refuse(UPDATE, `there is already a card type "${same.name}" (${same.id})`, 'pick another name')
    if (name !== had.name) patch.name = name
  }
  if (args.plural !== undefined) {
    const plural = kept(args.plural, OWN_TYPE_NAME_MAX)
    if (plural !== (had.plural ?? '')) patch.plural = plural || DELETE
  }
  if (args.tone !== undefined) {
    // A bundle's colour a type has is kept; never given to one that hasn't it.
    if (!(OWN_TONES as readonly string[]).includes(String(args.tone)) && args.tone !== had.tone) refuse(UPDATE, `${String(args.tone)} isn't one of the own colours`, `one of ${OWN_TONES.join(', ')}`)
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
  const onHeld: Write[] = []
  if (args.holds !== undefined) {
    if (typeof args.holds !== 'boolean') refuse(UPDATE, 'holds is yes or no', 'give holds as true or false')
    if (args.holds !== (had.holds === true)) patch.holds = args.holds || DELETE
    // Switched off: each card of it lets go of what it held, in the same step (the cards it held stay where they are).
    if (!args.holds && had.holds) for (const c of ctx.ws.cards) if (c.type === had.id && c.memberIds?.length) onCards.push({ coll: 'cards', id: c.id, patch: { memberIds: DELETE, updatedAt: ctx.now } })
  }
  if (args.judged !== undefined) {
    if (typeof args.judged !== 'boolean') refuse(UPDATE, 'judged is yes or no', 'give judged as true or false')
    if (args.judged !== (had.judged === true)) patch.judged = args.judged || DELETE
    // Switched off: each card's must-haves go, with their scores in matrices, in the same step.
    if (!args.judged && had.judged)
      for (const c of ctx.ws.cards)
        if (c.type === had.id && c.criteria?.length) {
          onCards.push({ coll: 'cards', id: c.id, patch: { criteria: DELETE, updatedAt: ctx.now } })
          onLenses.push(...criterionCascade(ctx, c.id, c.criteria.map((x) => x.id)))
        }
  }
  if (args.parts !== undefined) {
    if (typeof args.parts !== 'boolean') refuse(UPDATE, 'parts is yes or no', 'give parts as true or false')
    if (args.parts !== (had.parts === true)) patch.parts = args.parts || DELETE
  }
  if (args.role !== undefined) {
    const role = roleGiven(UPDATE, args.role)
    if (role !== (ownTypeDef(had).role ?? null)) patch.role = role ?? DELETE
    // No longer like a competitor: the features its cards list go, and what they were matched to.
    if (matchedListOf(had.role) && !matchedListOf(role)) {
      const of = new Set(ctx.ws.cards.filter((c) => c.type === had.id).map((c) => c.id))
      onHeld.push(
        ...ctx.ws.competitorFeatures.filter((f) => of.has(f.competitorId)).map((f): Write => ({ coll: 'competitorFeatures', id: f.id, del: true })),
        ...ctx.ws.comparisons.filter((c) => of.has(c.competitorId)).map((c): Write => ({ coll: 'comparisons', id: c.id, del: true })),
      )
    }
  }
  const could: Given = { plan: storedPlan(had.plan) ?? false, tested: had.tested === true }
  const can = { ...could }
  if (args.tested !== undefined && typeof args.tested !== 'boolean') refuse(UPDATE, 'tested is yes or no', 'give tested as true or false')
  // Made like a problem or an idea, it is tested too, unless told not to be (D-525).
  can.tested = args.tested ?? (could.tested || TESTED_ROLES.includes(String(patch.role)))
  if (can.tested !== could.tested) patch.tested = can.tested || DELETE
  if (args.plan !== undefined) can.plan = planGiven(UPDATE, args.plan)
  if (JSON.stringify(can.plan) !== JSON.stringify(could.plan)) patch.plan = can.plan || DELETE
  planByHand(ctx, UPDATE, can, Array.isArray(args.add) ? args.add : [])
  // No longer tested: what was learned of its cards goes with their status.
  if (could.tested && !can.tested) {
    const of = new Set(ctx.ws.cards.filter((c) => c.type === had.id).map((c) => c.id))
    onHeld.push(...ctx.ws.evidence.filter((e) => of.has(e.nodeId)).map((e): Write => ({ coll: 'evidence', id: e.id, del: true })))
  }
  onCards.push(...listChange(ctx, had, args, patch))
  if (args.links !== undefined) {
    const known = new Set<string>([...typesInOrder(), ...(ctx.ws.cardTypes ?? [])].map((t) => t.id))
    const links = linksAfter(UPDATE, had, args.links, known)
    if (JSON.stringify(links) !== JSON.stringify(had.links ?? [])) patch.links = links.length ? links : DELETE
  }
  const stepped = STEP_NAMES.some((k) => args[k] !== undefined)
  if (args.wide !== undefined && typeof args.wide !== 'boolean') refuse(UPDATE, 'wide is yes or no', 'give wide as true or false')
  // Its face's map (D-538 step 1.5): the looks as the steps leave them, `wide` as given or as it was.
  let looksNow: Record<string, FaceLook> | undefined = storedGroups(storedOf(had)).looks
  const gone = givenFields(could).filter((f) => !givenFields(can).includes(f)).map((f) => f.key)
  let stepsDone: { fields: HeldField[]; now: ValuesNow } = { fields: storedOf(had), now: new Map() }
  if (stepped || 'plan' in patch || 'tested' in patch) {
    const was = storedOf(had)
    // A stage stands by the badge when nothing else does (D-536): its field takes no row on the face.
    const badge = badgeTaken(can) ? undefined : (args.stage === undefined ? had.stage?.key : args.stage?.key)
    const { fields, off, cut, now } = fieldsAfter(was, args, givenFields(can).map((f) => f.key), badge, can)
    stepsDone = { fields, now }
    givenRoom(UPDATE, can, fields)
    // What it was given and isn't any more goes from its cards with it, in the same write as a field's values.
    for (const k of gone) off.add(k)
    // Their groups (D-538) are kept on the type beside them.
    const stored = storedGroups(fields)
    // A plan or a status switched on alone may move a field off the badge or the foot (fieldsAfter): written then too.
    const moved = !stepped && JSON.stringify(stored.fields) !== JSON.stringify(storedGroups(was).fields)
    if ((stepped && JSON.stringify(stored.fields) !== JSON.stringify(had.fields ?? [])) || moved) patch.fields = stored.fields.length ? stored.fields : DELETE
    if (stepped && JSON.stringify(stored.groups ?? {}) !== JSON.stringify(had.groups ?? {})) patch.groups = stored.groups ?? DELETE
    looksNow = stored.looks
    onCards.push(...valuesOff(ctx, had.id, off, cut, now))
    onLenses.push(...lensesFollow(ctx, had.id, now))
  }
  {
    const face = { ...(looksNow ? { looks: looksNow } : {}), ...((args.wide ?? had.face?.wide === true) ? { wide: true } : {}) }
    if (JSON.stringify(face) !== JSON.stringify(had.face ?? {})) patch.face = Object.keys(face).length ? face : DELETE
  }
  if (args.stage !== undefined || stepped) {
    const next = stageAfter(UPDATE, had, args.stage, stepsDone.fields, stepsDone.now)
    if (JSON.stringify(next ?? null) !== JSON.stringify(had.stage ?? null)) patch.stage = next ?? DELETE
  }
  // The type as it will be, for its counts and the others' (D-536).
  const become = (): CardTypeDoc => {
    const d = { ...had, ...patch, fields: stepped ? stepsDone.fields : had.fields } as Record<string, unknown>
    for (const [k, v] of Object.entries(patch)) if (isDelete(v)) delete d[k]
    return d as CardTypeDoc
  }
  {
    const before = countsOf(had.counts)
    // Not given: the ones it had, those no longer holding (a field dropped, holding switched off) let go quietly.
    const next = args.counts === undefined ? (before.length ? countsAfter(UPDATE, ctx, become(), before, before) : before) : countsAfter(UPDATE, ctx, become(), args.counts, before)
    if (JSON.stringify(next) !== JSON.stringify(before)) patch.counts = next.length ? next : DELETE
  }
  // Others counting this one's fields: a sum of one dropped or turned goes with it.
  if (stepped) onLenses.push(...countsFollow(ctx, typesThere(ctx, become()), (ctx.ws.cardTypes ?? []).filter((t) => t.id !== had.id)))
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
    writes: [stored ? { coll: 'cardTypes', id: had.id, patch: { ...patch, updatedAt: ctx.now } } : sixWhole(ctx, after), ...onCards, ...onHeld, ...onLenses],
    ids: {},
    meta: { kind: 'card type' },
  }
}

const STEP_NAMES = ['add', 'rename', 'drop', 'turn', 'place', 'group', 'choices', 'order'] as const

// What a type counts after a change (D-536): each as given, checked as it reads (counts.ts), against the workspace's
// types and fields: a count of a type names one there, a sum one of its number or money fields; a crafted one refused,
// saying why.
function countsAfter(op: string, ctx: OpCtx, after: CardTypeDoc, given: CountSpec[] | null, was: readonly CountSpec[] = []): CountSpec[] {
  if (given === null) return []
  if (!Array.isArray(given)) refuse(op, 'counts is a list', 'give every count it should have, or [] for none')
  if (given.length > OWN_COUNTS_MAX) refuse(op, `a card counts at most ${OWN_COUNTS_MAX} things`, 'keep the ones that say most')
  const read = countsOf(given)
  if (read.length !== given.length) {
    const bad = given.find((g) => countsOf([g]).length === 0)
    refuse(op, `${JSON.stringify(bad)} isn't a count a card can make`, `what: ${COUNT_WHAT.join(' | ')}; over: ${COUNT_OVER.join(' | ')}; a sum names its field; done isn't over rows`)
  }
  // Checked against the type as it will be (an ability switched on in the same call counts) and every type there.
  const self = ownTypeDef(after)
  const types = typesThere(ctx, after)
  return read.filter((c) => {
    const fault = countFault(c, self, types)
    if (!fault) return true
    // One it already had that no longer holds (its type deleted, its field dropped) goes quietly; a new one is refused.
    if (was.some((w) => JSON.stringify(w) === JSON.stringify(c))) return false
    refuse(op, fault, c.of && !types.has(c.of) ? 'count a type of this workspace, by its id' : c.over === 'members' ? 'switch holding on first, or count what is linked to it' : c.over === 'rows' ? 'switch its list on first' : 'a sum adds up a number or money field')
  })
}

// Every type there by id, `after` (the one changed or made) as it will be.
function typesThere(ctx: OpCtx, after?: CardTypeDoc, without?: string): Map<string, CardTypeDef> {
  return new Map<string, CardTypeDef>([...typesInOrder(), ...ownOnly(ctx.ws.cardTypes ?? []).filter((t) => t.id !== without).map(ownTypeDef), ...(after ? [ownTypeDef(after)] : [])].map((t) => [t.id, t]))
}

// The other types' counts that no longer hold once a type changed or went (D-536): each its own patch in the same step,
// as their links to a deleted type are.
function countsFollow(ctx: OpCtx, types: Map<string, CardTypeDef>, docs: readonly CardTypeDoc[]): Write[] {
  return docs.flatMap((d) => {
    const had = countsOf(d.counts)
    if (!had.length) return []
    const self = types.get(d.id) ?? ownTypeDef(d)
    const kept = had.filter((c) => !countFault(c, self, types))
    return kept.length === had.length ? [] : [{ coll: 'cardTypes' as const, id: d.id, patch: { counts: kept.length ? kept : DELETE, updatedAt: ctx.now } }]
  })
}

// A type's stage after a change (D-536): the one given, checked against its fields now, or the one it had, following its
// field (a value renamed keeps its meaning, one taken away or the field dropped takes it, a field no longer a choice
// ends it); stored only where a meaning differs from its place's.
function stageAfter(op: string, had: CardTypeDoc, given: UpdateCardTypeArgs['stage'], fields: StoredField[], now?: ValuesNow): StoredStage | undefined {
  if (given === null) return undefined
  if (given !== undefined) {
    if (!given || typeof given !== 'object' || typeof given.key !== 'string') refuse(op, 'stage names one of its choice fields by key', 'give stage as { key, means }, or null for none')
    const f = fields.find((x) => x.key === given.key)
    if (!f || f.kind !== 'choice') refuse(op, `${given.key} isn't a choice field of ${had.name}`, `a stage is one of its choices: ${fields.filter((x) => x.kind === 'choice').map((x) => x.key).join(', ') || 'it has none; add one first'}`)
    const means: Record<string, Meaning> = {}
    for (const [v, m] of Object.entries(given.means ?? {})) {
      const value = f.options?.find((o) => norm(o) === norm(v))
      if (!value) refuse(op, `"${v}" isn't one of ${f.label}'s values`, `its values: ${(f.options ?? []).join(', ')}`)
      if (!isMeaning(m)) refuse(op, `"${String(m)}" isn't what a stage's value can mean`, `one of ${MEANINGS.join(', ')}`)
      means[value] = m
    }
    const read = stageOf({ key: f.key, means }, fields)
    return read && storedStage(read.key, read.values)
  }
  const was = had.stage
  if (!was || typeof was !== 'object') return undefined
  // Every value's meaning as it was (stored or from its place), carried by the word each value is now: a value added
  // or taken away never changes what the others mean; a new one takes its place's.
  const old = stageOf(was, storedOf(had))
  const moved = now?.get(was.key)
  const means = Object.fromEntries((old?.values ?? []).flatMap(({ value: v, means: m }) => { const to = moved?.has(v) ? moved.get(v) : v; return to ? [[to, m]] : [] }))
  const read = stageOf({ key: was.key, means }, fields)
  return read && storedStage(read.key, read.values)
}

// The type's fields as stored, read as fieldsOf reads them (a crafted entry left out), each one's place said.
function storedOf(d: CardTypeDoc): HeldField[] {
  const def = ownTypeDef(d)
  // A stage by the badge is on the face too (D-536), though it takes no row there.
  const face = new Set([...def.face.rows, ...(d.stage?.key && def.face.head === d.stage.key ? [d.stage.key] : [])])
  // One said to stand by the badge (D-538 step 1.5), not the stage standing there by itself.
  const head = (Array.isArray(d.fields) ? d.fields : []).find((x) => x?.show === 'head' && x.key === def.face.head)?.key
  const showOf = (key: string): FieldPlace => (key === head ? 'head' : face.has(key) ? 'face' : def.face.foot.includes(key) ? 'foot' : 'panel')
  return def.fields.filter((f) => !f.given).map((f) => ({ key: f.key, label: f.label, kind: f.kind, ...(f.options ? { options: [...f.options] } : {}), show: showOf(f.key), ...(f.group ? { group: f.group } : {}), ...(def.face.looks?.[f.key] ? { look: def.face.looks[f.key] } : {}) }))
}

// What a step's list names, each key once and of a field the type has.
function keysIn(step: string, list: unknown, have: Map<string, HeldField>, key: (x: never) => unknown = (x) => x): string[] {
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
function fieldsAfter(was: HeldField[], s: FieldSteps, reserved: readonly string[] = [], badge?: string, can?: Given): { fields: HeldField[]; off: Set<string>; cut: Set<string>; now: ValuesNow } {
  const have = new Map(was.map((f) => [f.key, { ...f }]))
  const now: ValuesNow = new Map()
  const cut = new Set<string>()
  const drop = keysIn('drop', s.drop, have)
  const named = (step: string, list: unknown) => keysIn(step, list, have, (x: { key?: unknown }) => x?.key)
  for (const step of ['rename', 'turn', 'place', 'group', 'choices'] as const) {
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
    const f = have.get(p.key)!
    if (p.show !== undefined) {
      const show = placeOf(p.show)
      if (!show) refuse(UPDATE, `${String(p.show)} isn't where a field shows`, `one of ${FIELD_PLACES.join(', ')}`)
      f.show = show
    }
    const look = lookGiven(UPDATE, p.look)
    if (look) f.look = look
    // Its look not given, kept where it still fits; null, its place's first.
    else if (p.look === null || p.look === '' || (f.look && !looksFor(f.kind, f.show ?? 'panel').includes(f.look))) delete f.look
  }
  // A plan or a status switched on takes the badge and room at the foot (D-538 step 1.5): a field standing there and not
  // put there now moves to the face, or its panel when the face is full; the foot's last ones to the panel.
  const placedNow = new Set((s.place ?? []).filter((p) => p.show !== undefined).map((p) => p.key))
  if (can?.plan || can?.tested)
    for (const f of have.values())
      if (f.show === 'head' && !placedNow.has(f.key)) {
        f.show = faceCount([...have.values()]) < OWN_FACE_ROWS_MAX ? 'face' : 'panel'
        delete f.look
      }
  const footRoom = OWN_FACE_FOOT_MAX - planFoot(can)
  const footing = [...have.values()].filter((f) => f.show === 'foot' && !placedNow.has(f.key))
  for (const f of footing.slice(Math.max(0, footRoom - [...have.values()].filter((x) => x.show === 'foot' && placedNow.has(x.key)).length))) {
    f.show = 'panel'
    delete f.look
  }
  for (const g of s.group ?? []) {
    const f = have.get(g.key)!
    const group = groupGiven(g.group, [...have.values()].filter((x) => x !== f))
    if (group) f.group = group
    else delete f.group
  }
  for (const c of s.choices ?? []) {
    const f = have.get(c.key)!
    // Several values with given values change them as a choice does (D-538); typed freely, they have none to change.
    if (f.kind !== 'choice' && !(f.kind === 'choices' && f.options?.length)) refuse(UPDATE, `${f.label} has no values to pick from`, f.kind === 'choices' ? 'its words are typed freely on each card; to have values to pick from, make a new field of several with them' : 'only a choice, or several values given to pick from, has values to add or take away')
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
    // Its values in this order (a bundle's type put back as its file has it), when they are the same values.
    const order = Array.isArray(c.order) ? c.order.map(String) : undefined
    if (order && order.length === f.options.length && f.options.every((o) => order.includes(o))) f.options = order
    now.set(f.key, new Map([...became].filter(([o, w]) => o !== w)))
  }
  for (const k of drop) {
    have.delete(k)
    cut.delete(k)
  }
  const fields = [...have.values()]
  const added = Array.isArray(s.add) ? s.add : s.add === undefined ? [] : refuse(UPDATE, 'add is a list', 'give add as a list of new fields')
  const taken = [...reserved, ...was.map((f) => f.key)]
  for (const a of added) {
    const label = kept(a?.label, OWN_TYPE_NAME_MAX)
    if (!label) refuse(UPDATE, 'a field needs a label', 'name it as it reads on the card')
    const kind = kindOf(a.kind)
    const options = valuesGiven(UPDATE, label, kind, a.options)
    // Its key given (a bundle's type put back as its file has it) when it is one and free; else made from its label.
    const key = typeof a.key === 'string' && fieldKeyFor(a.key, taken) === a.key ? a.key : fieldKeyFor(label, taken)
    taken.push(key)
    const show = placeOf(a.show) ?? (faceCount(fields, badge) < OWN_FACE_ROWS_MAX ? 'face' : 'panel')
    const group = groupGiven(a.group, fields)
    const look = lookGiven(UPDATE, a.look)
    fields.push({ key, label, kind, ...(options ? { options } : {}), show, ...(group ? { group } : {}), ...(look ? { look } : {}) })
  }
  // The order: those named first as named, the rest after as they were (a new field among them by its key).
  const order = s.order === undefined ? [] : keysIn('order', s.order, new Map(fields.map((f) => [f.key, f])))
  const ordered = [...order.map((k) => fields.find((f) => f.key === k)!), ...fields.filter((f) => !order.includes(f.key))]
  labelsOnce(UPDATE, ordered)
  faceRoom(UPDATE, ordered, badge, can)
  return { fields: ordered, off: new Set(drop), cut, now }
}

// What changes in a card's or a row's `values` after the steps, by path: a dropped field's or a taken away choice's value
// off, a renamed one its new word, a long one turned into text cut to TITLE_MAX.
function valuesAfter(values: Record<string, unknown>, off: Set<string>, cut: Set<string>, now: ValuesNow): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(values)) {
    // Several values (D-538) follow word by word: a renamed one its new word, a taken away one gone, the list kept.
    if (Array.isArray(v) && !off.has(k)) {
      const map = now.get(k)
      const next = map ? v.flatMap((w) => (map.has(String(w)) ? (map.get(String(w)) === null ? [] : [map.get(String(w))!]) : [w])) : v
      if (next.length !== v.length || next.some((w, i) => w !== v[i])) out[`values.${k}`] = next.length ? next : DELETE
      continue
    }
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
  const next: StoredList = { one: read?.one ?? '', ...(was?.many ? { many: was.many } : {}), ...(read?.fields.length ? { fields: read.fields.map((f) => ({ key: f.key, label: f.label, kind: f.kind, ...(f.options ? { options: [...f.options] } : {}) })) } : {}), ...(read?.groupBy ? { groupBy: read.groupBy } : {}), ...(read?.compares ? { compares: read.compares } : {}) }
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
    if ('group' in args.listFields) refuse(UPDATE, "a list's rows have no groups", 'leave group out of listFields')
    const { fields, off, cut, now } = fieldsAfter((next.fields ?? []).map((f) => ({ ...f, show: 'panel' })), args.listFields, [ROW_NAME])
    if (fields.length > OWN_LIST_FIELDS_MAX) refuse(UPDATE, `a list's rows have at most ${OWN_LIST_FIELDS_MAX} fields besides their name`, 'keep the ones that matter')
    const several = fields.find((f) => f.kind === 'choices')
    if (several) refuse(UPDATE, `a ${next.one || 'row'} holds one value a field, so ${several.label} can't hold several`, "make it a choice, or put the rows' words in text")
    const plain = fields.map(({ show: _show, look: _look, ...f }) => f)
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
  // Compared with another type, or with none (D-538): every row's match to the old one goes in the same step.
  if (args.list?.compares !== undefined) {
    const here = [...typesInOrder(), ...ownOnly(ctx.ws.cardTypes ?? []).map((d) => ownTypeDef(d as CardTypeDoc))]
    const to = comparedWith(UPDATE, args.list.compares, here, had.id).compares
    if (to) next.compares = to
    else delete next.compares
    if (to !== read?.compares) for (const r of rows) if (r.ours) out.push({ coll: 'items', id: r.id, patch: { ours: DELETE, updatedAt: ctx.now } })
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
  // Test an idea's six go only with their bundle, as Bundles offers (D-538 phase 4 step 4.5c).
  if (isSixId(args.type)) refuse(DROP, `${String(args.type)} is one of Test an idea's six`, 'they go when Test an idea is taken out, each with no cards')
  const had = (ctx.ws.cardTypes ?? []).find((t) => t.id === args.type)
  if (!had) refuse(DROP, `${String(args.type)} isn't a card type of this workspace`, "a workspace's own type's id starts with ct-")
  const n = ctx.ws.cards.filter((c) => c.type === had.id).length
  if (n) refuse(DROP, `${n} card${n === 1 ? ' is' : 's are'} ${had.name}`, 'delete them first, or give them another type')
  // The other types' links to it go with it, so undo brings both back.
  const linked = linksWithout(ctx.ws.cardTypes ?? [], had.id)
  // What the others count of it goes too (D-536), in the same patch as their links where both change.
  const counting = countsFollow(ctx, typesThere(ctx, undefined, had.id), (ctx.ws.cardTypes ?? []).filter((t) => t.id !== had.id))
  const others: Write[] = [
    ...linked.map((o): Write => ({ coll: 'cardTypes', id: o.id, patch: { links: o.links.length ? o.links : DELETE, ...(counting.find((w) => w.id === o.id)?.patch ?? {}), updatedAt: ctx.now } })),
    ...counting.filter((w) => !linked.some((o) => o.id === w.id)),
  ]
  return { op: DROP, label: `delete card type ${had.name}`, writes: [{ coll: 'cardTypes', id: had.id, del: true }, ...others], ids: {}, meta: { kind: 'card type' } }
}
