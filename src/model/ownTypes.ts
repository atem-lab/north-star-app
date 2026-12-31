// A workspace's own card types (D-499 phase 2–3's first slice, docs/specs/card-types.md §5.1; built for the Catalyst
// demo, D-502): a `cardTypes/{id}` doc made by an owner, an editor or the agent (`create_card_type`), turned into the
// same CardTypeDef the Founder pack's six are, so the app asks it one way (cardTypes.ts' `findType`). Its cards live in
// the one `cards` collection (§5.2), their own fields in `values`. What it can do: a title, notes, tags, links, its fields
// shown in its panel, and, switched on (phase 4), holding cards as a package does (`holds`, its members in
// `memberIds`), being rated with a plan
// (`plan`), being tested with evidence (`tested`) or being like one of the six (`role`); no parts. Pure: no Firebase.
import type { CardTypeDef, TypeField, TypeList, TypeRelation } from './cardTypes'
import { FACE_LOOKS, looksFor, type FaceLook } from './faceLooks'
import type { AnyType } from './cards'
import { stageOf, type StoredStage } from './stage'
import { countsOf, type CountSpec } from './counts'
import { isBundleId } from './packs'
import { FEATURE_EFFORTS, FEATURE_IMPACTS, FEATURE_PRIORITIES, VALIDATIONS } from './cardValues'
import { LINK_KINDS, linkLabel, type KnownKind } from './edges'
import { flat, kept, norm } from './words'
import { ID_MAX, OWN_FACE_FOOT_MAX, OWN_FACE_ROWS_MAX, OWN_LINKS_MAX, OWN_LIST_FIELDS_MAX, OWN_TYPE_ID_MAX, OWN_TYPE_FIELDS_MAX, OWN_TYPE_MEANING_MAX, OWN_TYPE_NAME_MAX, OWN_TYPE_OPTION_MAX, OWN_TYPE_OPTIONS_MAX, OWN_TYPE_ASK_MAX } from './limits'

// The colours a workspace's types take (D-499: six of their own, the six's stay theirs), as tokens (`--type-<tone>`).
// What a type is for (card-types.md §4.5): app features written for one meaning (the FOR filter, the confidence rule, the
// priorities, the agent's skills) find their types by role, never by name. A type with no role is left out of them.
export const TYPE_ROLES = ['who', 'pain', 'rival', 'bet', 'build', 'group'] as const
export type TypeRole = (typeof TYPE_ROLES)[number]

export const OWN_TONES = ['gold', 'lime', 'fuchsia', 'sand', 'slate', 'chalk'] as const
export type OwnTone = (typeof OWN_TONES)[number]
// The colours of Test an idea's first types (D-498, `--type-customer`…), which a bundle's file may give its types (D-538
// phase 4): kept on a type once given, never offered for one being made.
const BUNDLE_TONES = ['customer', 'problem', 'competitor', 'idea', 'feature', 'package'] as const // kit-ok: colours' names (--type-*), not types
// Every colour a type may have as stored.
export const TYPE_TONES: readonly string[] = [...OWN_TONES, ...BUNDLE_TONES]

// A field of a workspace's type: text, long text, a number, a choice of a few values (§4.1's first kinds), a date or
// money (D-536: kept as `YYYY-MM-DD` and as a number in the workspace's currency, values.ts), several values and a web
// address (D-538, founder-bundle.md §8 step 1.1: `choices` a list, of its given values or typed freely as regions are;
// `link` an http or https address).
export const OWN_FIELD_KINDS = ['text', 'long', 'number', 'choice', 'date', 'money', 'choices', 'link'] as const
export type OwnFieldKind = (typeof OWN_FIELD_KINDS)[number]
// A list's rows hold one value a field (data/cards.ts' rows), so never several.
export const ROW_FIELD_KINDS: readonly OwnFieldKind[] = OWN_FIELD_KINDS.filter((k) => k !== 'choices')
// The kinds that may be given values to pick from: a choice must have them, several values may.
export const pickedFrom = (kind: unknown): boolean => kind === 'choice' || kind === 'choices'

// The signs a type takes (D-499: one drawn set, shown only on its small card in the `+` menu); drawn by
// ui/icons/types.tsx. The Founder pack's six use some of them (people, warn, flag, bulb, box, stack).
export const TYPE_ICONS = ['star', 'coin', 'scale', 'flag', 'warn', 'box', 'truck', 'people', 'building', 'chart', 'target', 'beaker', 'calendar', 'bolt', 'leaf', 'key', 'shield', 'pin', 'chat', 'puzzle', 'bulb', 'stack'] as const
export type TypeIconName = (typeof TYPE_ICONS)[number]
export const isTypeIcon = (v: unknown): v is TypeIconName => (TYPE_ICONS as readonly unknown[]).includes(v)

// Where a field shows (§4.2, D-538 step 1.5): beside the badge (`head`, one field), as a row on the card's face, as a
// small fact at its foot, or only in its panel.
export const FIELD_PLACES = ['head', 'face', 'foot', 'panel'] as const
export type FieldPlace = (typeof FIELD_PLACES)[number]

// What a planned type's cards are rated by (§3.3, D-523): a feature's own three, read from the same lists, so decks, the
// priorities template and its suggested order take them alike. Kept in `values` under their keys like its other fields,
// but the type's, not the person's: there while `plan` is on, gone from every card when it is switched off.
const PLAN_FIELDS: readonly TypeField[] = [
  { key: 'priority', label: 'priority', kind: 'choice', options: FEATURE_PRIORITIES, given: true },
  { key: 'impact', label: 'impact', kind: 'choice', options: FEATURE_IMPACTS, given: true },
  { key: 'effort', label: 'effort', kind: 'choice', options: FEATURE_EFFORTS, given: true },
]
export const PLAN_KEYS: readonly string[] = PLAN_FIELDS.map((f) => f.key)
// How far a tested type's card is (D-525): the status of a problem or an idea, kept as the plan is, gone with `tested`.
const TEST_FIELD: TypeField = { key: 'validation', label: 'status', kind: 'choice', options: VALIDATIONS, given: true }
// Every field a type may be given by what it can do, kept in its cards' `values` and read as every card's own; and those
// this type is given.
export const GIVEN_KEYS: readonly string[] = [...PLAN_KEYS, TEST_FIELD.key]
// A type's plan as stored (D-538 phase 4, the user 2026-12-30: a type's plan chooses its fields): `true`, all three; or
// the ones it chose, in their order (a package's impact and effort).
export type StoredPlan = true | string[]
// The plan's fields a type has, in their order; none when it has no plan.
export const planKeysOf = (v: unknown): string[] => (v === true ? [...PLAN_KEYS] : Array.isArray(v) ? PLAN_KEYS.filter((k) => v.includes(k)) : [])
// Its plan as stored: all three `true`, some their list, none nothing.
export function storedPlan(v: unknown): StoredPlan | undefined {
  const keys = planKeysOf(v)
  return keys.length === PLAN_KEYS.length ? true : keys.length ? keys : undefined
}
// What a plan puts on the face (D-523): its priority by the badge, or beside a status a word at the foot; the rest at the
// foot.
export function planOnFace(plan: unknown, tested: boolean): { head?: string; foot: string[] } {
  const keys = planKeysOf(plan)
  const first = PLAN_KEYS[0]
  return { ...(keys.includes(first) && !tested ? { head: first } : {}), foot: keys.filter((k) => k !== first || tested) }
}
export const givenFields = (d: { plan?: unknown; tested?: boolean }): readonly TypeField[] => [...PLAN_FIELDS.filter((f) => planKeysOf(d.plan).includes(f.key)), ...(d.tested === true ? [TEST_FIELD] : [])]
// What a person's own type may be like (§4.5, D-525): a customer, a problem, a competitor or an idea, and what the app
// does with one of those it does with it. A feature and a package are their abilities (a plan, holding cards), no role.
export const OWN_ROLES = ['who', 'pain', 'rival', 'bet'] as const
// Those whose six are tested: a type made like one is tested too, unless said otherwise.
export const TESTED_ROLES: readonly string[] = ['pain', 'bet']
// The list a type of a role keeps as the pack's does, its rows matched to cards of ours: a competitor's features (D-164).
export const matchedListOf = (role: unknown): TypeList | undefined => (role === 'rival' ? RIVAL_LIST : undefined)
const RIVAL_LIST: TypeList = { key: 'features', label: 'features', one: 'feature', many: 'features', groupBy: 'category', matches: 'feature', onFace: true }
// Where a tested card is (D-536): a hypothesis not started, being tested under way, validated done, invalidated stopped.
const TESTED_STAGE = { key: 'validation', values: [{ value: 'hypothesis', means: 'todo' }, { value: 'testing', means: 'going' }, { value: 'validated', means: 'done' }, { value: 'invalidated', means: 'stopped' }] } as const
export type OwnRole = (typeof OWN_ROLES)[number]
// How many fields of its own a type may have: a card's `values` hold those it is given beside them.
export const fieldsMax = (d: { plan?: unknown; tested?: boolean }) => OWN_TYPE_FIELDS_MAX - givenFields(d).length

// Its id: `ct-` and its name in small letters (`ct-partner`), so a pack's id is never taken (firestore.rules holds it).
const OWN_TYPE_ID = new RegExp(`^ct-[a-z0-9-]{1,${OWN_TYPE_ID_MAX}}$`)
export const isOwnTypeId = (id: string | null | undefined) => !!id && OWN_TYPE_ID.test(id)

// The collection every card is kept in (§5.2; Test an idea's six's too since D-538 phase 4 step 4.5).
export const OWN_CARDS = 'cards'

// A card's value in one of its type's fields, as a card holds it in memory: a workspace's own type's in `values`, one
// of Test an idea's six's read to the top of the card (cards.ts' toCards), where every screen reads it.
export const cardField = (c: { type: string; values?: Record<string, unknown> }, key: string): unknown => (isOwnTypeId(c.type) ? c.values?.[key] : (c as Record<string, unknown>)[key])

// A `cardTypes/` doc as stored.
export type CardTypeDoc = {
  id: string
  name: string
  plural?: string
  tone: string
  icon?: string
  meaning?: string
  fields?: StoredField[]
  // The head each field stands under in its card's panel (D-538), a field's key → its group; one map on the type, since
  // on each field the rules would check it 24 times, past what a rule may cost.
  groups?: Record<string, string>
  // Its card's face (D-538 step 1.5): each shown field's look, a field's key → its look (looksFor), and a wide card; one
  // map on the type, as `groups`.
  face?: StoredFace
  // It holds other cards as a package does (phase 4, §3.3): members picked in its panel, folded into it or laid out.
  holds?: boolean
  // Its cards have parts of their own type (D-536 step 4, as the six's do, D-226): `part of` links, a tree folded inside.
  parts?: boolean
  // Its cards are rated by priority, impact and effort (D-523), for decks and priorities; or by the ones it chose (D-538
  // phase 4: a package by impact and effort).
  plan?: StoredPlan
  // Its cards are tested: a status, and evidence for and against (D-525).
  tested?: boolean
  // Its cards list what they are judged on (D-538 step 1.3, a feature's must-haves, D-133): a matrix unfolds them into
  // rows, the card's cell reading from them.
  judged?: boolean
  // What it is for (D-523): `who`, its cards are who others are for.
  role?: string
  // Its letter in the `+` menu, the question an empty card of it asks and its notes' hint (D-538 phase 4: Test an idea's
  // customer `c`, `Who are they?`, `What do they do all day?`): given by a bundle's file, kept as the type changes.
  letter?: string
  question?: string
  hint?: string
  // Its several-values fields read as places, by key (a competitor's regions: `Europe` holds `Germany`); one list on the
  // type, as `groups`, since on each field the rules would pay for it 24 times.
  places?: string[]
  // A list inside it (phase 4.2, §3.3): rows that live only in its card, each a name and a few fields of its own.
  list?: StoredList
  // The links its cards are expected to have (phase 5, §4.4).
  links?: StoredLink[]
  // The bundle it came with (D-530), a bundle's id; none, made here.
  bundle?: string
  // Where its cards are (D-536): one of its choice fields, and what each value means (stage.ts).
  stage?: StoredStage
  // What its cards' faces count (D-536, counts.ts).
  counts?: CountSpec[]
  createdAt?: number
  createdBy?: string
  updatedAt?: number
}

// A field as stored: `show` says where it shows; a type with none said shows its first fields on the face (as D-502's
// types were made).
export type StoredField = { key: string; label: string; kind: string; options?: string[]; show?: FieldPlace }
// A field as the ops hold it while they change a type: with its group (D-538), which is stored on the type, `groups`
// (storedGroups), never on the field.
export type HeldField = StoredField & { group?: string; look?: FaceLook }
// A type's face as stored (D-538 step 1.5): looks by a field's key, and whether its cards are wide.
export type StoredFace = { looks?: Record<string, string>; wide?: boolean }

// A type's list inside as stored (phase 4.2): what a row is called (one, many), its fields besides its name (the kinds a
// type's fields have; no `show`, a row shows in its card's panel and face whole), the choice field it is grouped by.
export type StoredList = { one: string; many?: string; fields?: StoredField[]; groupBy?: string; compares?: string }

// A type a list may be compared with (D-538): a pack's or a workspace's own, by its id as stored; whether it is there is
// read where it is used (findType), so a type gone compares with nothing.
const COMPARES_ID = /^[a-z][a-z0-9-]{0,44}$/
export const comparesOf = (v: unknown): string | undefined => (typeof v === 'string' && COMPARES_ID.test(v) ? v : undefined)

// A link a type's cards have, as stored (phase 5): the type it goes to (a pack's or a workspace's own), its kind, what its
// section is called on that type's panel (none: many of this type), and whether a card without one is said to need it.
export type StoredLink = { to: string; kind: string; there?: string; must?: boolean }

// What changes in a type's links, by the type each goes to: `set` makes one or changes what it says of it, `drop` takes
// one away. `there: null`, its section on the other type is called by this type's name for many again.
export type LinkSteps = { set?: { to: string; kind?: string; there?: string | null; must?: boolean }[]; drop?: string[] }

// The one list a workspace's own type may have, and the key its rows are kept by (`items/{id}`'s `list`): a pack's
// lists have their own keys (a competitor's `features`), so a row never reads as another's.
export const OWN_LIST = 'rows'

// A row of a list inside a card (phase 4.2), as kept in `items/{id}`: its card, its name and its fields' values by key
// in `values` (the name at `values.name`, so a field is never called `name`).
// `ours`: the card it is matched to, when its list is compared with a type (D-538).
export type ListRow = { id: string; cardId: string; list: typeof OWN_LIST; values: Record<string, string | number>; ours?: string; createdAt?: number; updatedAt?: number }
export const ROW_NAME = 'name'
// Its name, as read.
export const rowName = (r: { values: Record<string, unknown> }) => (typeof r.values?.[ROW_NAME] === 'string' ? (r.values[ROW_NAME] as string) : '')

// A name or label in plain small letters, digits and dashes (`Müşteri` → `musteri`, `Revenue & advantage` →
// `revenue-advantage`): accents stripped (every combining mark, `\p{M}`), a few letters that don't decompose spelt
// out, anything else a dash; '' when nothing is left (a name in another script).
const SPELT: Record<string, string> = { ı: 'i', ß: 'ss', æ: 'ae', ø: 'o', œ: 'oe', đ: 'd', ł: 'l', þ: 'th', ð: 'd' }
export function slugOf(text: string): string {
  return flat(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[ıßæøœđłþð]/g, (c) => SPELT[c] ?? c)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// `base`, or `base-2`, `base-3`… the first not in `taken`, never longer than `max` (the base cut, never the number).
function freeOf(base: string, taken: ReadonlySet<string>, max: number): string {
  const fit = (s: string, room: number) => s.slice(0, room).replace(/-+$/, '')
  const first = fit(base, max)
  if (!taken.has(first)) return first
  for (let n = 2; ; n++) {
    const end = `-${n}`
    const key = `${fit(base, max - end.length)}${end}`
    if (!taken.has(key)) return key
  }
}

// A new type's id (the fix plan's decision 2): `ct-` and its name's letters (`Business partner` →
// `ct-business-partner`), `-2`, `-3`… when that is taken, `ct-type` when nothing is left of the name. Only names are
// ever refused for being taken (create_card_type), never an id: a type renamed leaves its id behind, free to be
// suffixed past. Ids made before stay.
export function typeIdFor(name: string, taken: Iterable<string> = []): string {
  const ids = new Set([...taken].filter((id) => id.startsWith('ct-')).map((id) => id.slice(3)))
  return `ct-${freeOf(slugOf(name) || 'type', ids, OWN_TYPE_ID_MAX)}`
}

// A field's key, the one way it is made (create and update alike): its label's letters (`Revenue source` →
// `revenue-source`), `field` when nothing is left, `-2`, `-3`… past the keys `taken`; at most OWN_FIELD_KEY_MAX, so
// an export brings it back whole (clean.ts). A field's key never changes once made.
const OWN_FIELD_KEY_MAX = OWN_TYPE_NAME_MAX
export const fieldKeyFor = (label: string, taken: Iterable<string> = []) => freeOf(slugOf(label) || 'field', new Set(taken), OWN_FIELD_KEY_MAX)

// What a field's key may be where it is read (a card's `values.<key>` is written by path): small letters, digits and
// dashes, at most ID_MAX (as clean.ts keeps it on import).
const FIELD_KEY = /^[a-z0-9-]+$/
const isFieldKey = (v: unknown): v is string => typeof v === 'string' && v.length <= ID_MAX && FIELD_KEY.test(v)

// A number field's value as typed: one number, a decimal comma or point (`1,5` and `1.5` alike), groups of three apart
// by the other mark (`1.234,5`, `1,234.5`) or by spaces; null for anything else (`abc`, `1-2`, a date, `n/a`).
export function readNumber(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v !== 'string') return null
  const s = v.trim().replace(/(\d)[\s\u00a0\u202f](?=\d{3}\b)/g, '$1')
  const m = /^([-+]?)(\d+(?:([.,])\d{3})*)(?:([.,])(\d+))?$/.exec(s)
  if (!m) return null
  const [, sign, whole, group, dec, frac] = m
  // One mark, once: the decimal (`1,5`, `2.25`), except before exactly three digits (`1,000`, `1.500`), which is a
  // thousand in one way of writing and a decimal in the other: never guessed, the reader asks for one of them. Two
  // kinds: the last the decimal, the others groups.
  let int = whole
  let fraction = frac
  if (group && !dec) {
    const marks = whole.match(/[.,]/g)!
    if (marks.length === 1) return null
    int = whole.replace(/[.,]/g, '')
  } else if (group) {
    if (group === dec) return null
    int = whole.replace(/[.,]/g, '')
  }
  const n = Number(`${sign}${int}${fraction ? `.${fraction}` : ''}`)
  return Number.isFinite(n) ? n : null
}

// Many of a type, when none is said: `Partner` → `Partners`, `Business` → `Businesses`, `Agency` → `Agencies`,
// `CRM` → `CRMs`.
export function pluralOf(name: string): string {
  if (/^[A-Z0-9]{2,}$/.test(name.split(' ').pop() ?? '')) return `${name}s`
  const up = /[A-Z]$/.test(name)
  const end = (s: string) => (up ? s.toUpperCase() : s)
  if (/[^aeiou]y$/i.test(name)) return `${name.slice(0, -1)}${end('ies')}`
  if (/(s|x|z|ch|sh)$/i.test(name)) return `${name}${end('es')}`
  return `${name}${end('s')}`
}

// A type's `+` menu letter as stored: one small letter, else none.
export const letterOf = (v: unknown): string => (typeof v === 'string' && /^[a-z]$/.test(v) ? v : '')
const toneOf = (t: string): string => (TYPE_TONES.includes(t) ? t : 'chalk')

// Its fields as read: only from a list, each with a key the app could have made (once) and a label, the label and a
// choice's values held to their limits on one line, a choice's value once. Anything else (a crafted write) is left out.
function fieldsOf(d: CardTypeDoc): TypeField[] {
  const seen = new Set<string>()
  return storedFields(d).flatMap((f) => {
    const label = kept(f.label, OWN_TYPE_NAME_MAX)
    if (!isFieldKey(f.key) || !label || seen.has(f.key)) return []
    seen.add(f.key)
    const kind = (OWN_FIELD_KINDS as readonly string[]).includes(f.kind) ? (f.kind as OwnFieldKind) : 'text'
    const options = pickedFrom(kind) ? optionsOf(f.options) : undefined
    const group = kept(d.groups && typeof d.groups === 'object' ? (d.groups as Record<string, unknown>)[f.key] : undefined, OWN_TYPE_NAME_MAX)
    return [{ key: f.key, label, kind, ...(options?.length || kind === 'choice' ? { options } : {}), ...(group ? { group } : {}), ...(kind === 'choices' && Array.isArray(d.places) && d.places.includes(f.key) ? { places: true as const } : {}) }]
  })
}

// A choice's values as read: from a list, each on one line within OWN_TYPE_OPTION_MAX, each once (compared as typed, `norm`).
export function optionsOf(v: unknown): string[] {
  const out: string[] = []
  for (const o of Array.isArray(v) ? v : []) {
    const k = kept(o, OWN_TYPE_OPTION_MAX)
    if (k && !out.some((x) => norm(x) === norm(k))) out.push(k)
  }
  return out.slice(0, OWN_TYPE_OPTIONS_MAX)
}

// The stored fields that are fields at all: a list's entries that are objects, at most OWN_TYPE_FIELDS_MAX.
const storedFields = (d: CardTypeDoc): StoredField[] => (Array.isArray(d.fields) ? d.fields : []).filter((f): f is StoredField => !!f && typeof f === 'object').slice(0, OWN_TYPE_FIELDS_MAX)

// Fields as the ops hold them, written as stored (D-538): their groups taken off them into the type's `groups`.
// Their looks (D-538 step 1.5) likewise into `looks`, the face's map, kept only where the field shows in that look.
export function storedGroups(fields: readonly HeldField[]): { fields: StoredField[]; groups?: Record<string, string>; looks?: Record<string, FaceLook> } {
  const groups = Object.fromEntries(fields.flatMap((f) => (f.group ? [[f.key, f.group]] : [])))
  const looks = Object.fromEntries(fields.flatMap((f) => (f.look && looksFor(f.kind, f.show ?? 'panel').includes(f.look) ? [[f.key, f.look]] : [])))
  return { fields: fields.map(({ group: _group, look: _look, ...f }) => f), ...(Object.keys(groups).length ? { groups } : {}), ...(Object.keys(looks).length ? { looks } : {}) }
}
// A field's look as stored (D-538 step 1.5), if it is one.
const lookOf = (d: Pick<CardTypeDoc, 'face'>, key: string): FaceLook | undefined => {
  const v = d.face && typeof d.face === 'object' && d.face.looks && typeof d.face.looks === 'object' ? (d.face.looks as Record<string, unknown>)[key] : undefined
  return (FACE_LOOKS as readonly unknown[]).includes(v) ? (v as FaceLook) : undefined
}

// What a judged type's cards are judged on (D-538 step 1.3): a feature's must-haves (D-133), the same list on any type,
// kept on the card as `criteria`, at most 8 (as the rules say), scored as a matrix's rows (D-249).
const JUDGED_LIST = { key: 'criteria', label: 'judged on', one: 'must-have', many: 'must-haves', scored: true, onFace: false } as const

// Its fields as its panel's sections (D-538): under their groups' heads in the order each group first comes (the same
// word in another case is the same group), those in none under `details` where the first of them is.
export function fieldSections(fields: readonly TypeField[]): { section: string; fields: string[] }[] {
  const out: { section: string; fields: string[] }[] = []
  for (const f of fields) {
    const name = f.group ?? 'details'
    const at = out.find((s) => norm(s.section) === norm(name))
    if (at) at.fields.push(f.key)
    else out.push({ section: name, fields: [f.key] })
  }
  return out
}

// A list's fields as read, as a type's are (fieldsOf), at most OWN_LIST_FIELDS_MAX, never one keyed as the row's name.
function listFieldsOf(l: StoredList): TypeField[] {
  // A row holds one value a field: one stored as several (a crafted write) reads as text.
  return fieldsOf({ fields: (Array.isArray(l.fields) ? l.fields : []).filter((f) => !!f && typeof f === 'object' && f.key !== ROW_NAME).slice(0, OWN_LIST_FIELDS_MAX) } as CardTypeDoc).map((f) => (f.kind === 'choices' ? { key: f.key, label: f.label, kind: 'text' as const } : f))
}

// Its list as the app reads it: one with a name for one and many, else none.
export function listOf(d: Pick<CardTypeDoc, 'list'>): { one: string; many: string; fields: TypeField[]; groupBy?: string; compares?: string } | null {
  const l = d.list
  if (!l || typeof l !== 'object') return null
  const one = kept(l.one, OWN_TYPE_NAME_MAX)
  const many = kept(l.many, OWN_TYPE_NAME_MAX) || (one && pluralOf(one))
  if (!one) return null
  const fields = listFieldsOf(l)
  const groupBy = fields.find((f) => f.key === l.groupBy && f.kind === 'choice')?.key
  const compares = comparesOf(l.compares)
  return { one, many, fields, ...(groupBy ? { groupBy } : {}), ...(compares ? { compares } : {}) }
}

// The fields its card's face shows as rows: those said to (`show: 'face'`), else its first ones; never `except`, the stage
// standing by the badge (D-536).
function faceRows(d: CardTypeDoc, except?: string): string[] {
  const fields = storedFields(d).filter((f) => isFieldKey(f.key) && f.key !== except)
  const said = fields.some((f) => f.show)
  return (said ? fields.filter((f) => f.show === 'face') : fields).slice(0, OWN_FACE_ROWS_MAX).map((f) => f.key)
}

// The fields its card's face shows at its foot (D-538 step 1.5), those said to, after what its plan puts there, all of
// them at most OWN_FACE_FOOT_MAX; and the one said to stand by the badge, when nothing it is given stands there and its
// kind can (looksFor).
function footFields(d: CardTypeDoc, mine: readonly TypeField[], taken: number): string[] {
  const said = new Set(storedFields(d).filter((f) => f.show === 'foot').map((f) => f.key))
  return mine.filter((f) => said.has(f.key)).slice(0, Math.max(0, OWN_FACE_FOOT_MAX - taken)).map((f) => f.key)
}
function headField(d: CardTypeDoc, mine: readonly TypeField[]): string | undefined {
  const said = storedFields(d).find((f) => f.show === 'head')?.key
  const f = mine.find((x) => x.key === said)
  return f && looksFor(f.kind, 'head').length ? f.key : undefined
}

// A field's kind may turn only where every value it holds still reads (card-types.md §5.3, step 3.4): text and long
// text either way; a number, a choice or a date into text; a number and money either way (D-536); an address into text
// (D-538). Several values hold a list, which no other kind reads. Any other change is a new field.
export const SAFE_TURNS: Record<OwnFieldKind, readonly OwnFieldKind[]> = { text: ['long'], long: ['text'], number: ['money', 'text', 'long'], choice: ['text', 'long'], date: ['text', 'long'], money: ['number', 'text', 'long'], choices: [], link: ['text', 'long'] }

// How much a type is used: its cards, and how many of them hold a value in each field (what deleting one asks about).
export function typeUse(cards: readonly { type: string; values?: Record<string, unknown> }[], id: string): { cards: number; values: Record<string, number> } {
  const values: Record<string, number> = {}
  let n = 0
  for (const c of cards) {
    if (c.type !== id) continue
    n++
    for (const [k, v] of Object.entries(c.values ?? {})) if (v !== undefined && v !== '') values[k] = (values[k] ?? 0) + 1
  }
  return { cards: n, values }
}

// A name inside a sentence: small letters, an acronym kept (`Which partner?`, `Which CRM?`).
export const inText = (name: string) => name.split(' ').map((w) => (/^[A-Z0-9]{2,}$/.test(w) ? w : w.toLowerCase())).join(' ')

// Its links as read (phase 5): each to another type, once, of a kind there is; at most OWN_LINKS_MAX. Whether the type it
// goes to is still there is asked where it's used (cardTypes.ts), since a type is read alone.
function linksOf(d: CardTypeDoc, plural: string): TypeRelation[] {
  const seen = new Set<string>([d.id])
  return (Array.isArray(d.links) ? d.links : [])
    .flatMap((l): TypeRelation[] => {
      const known = l && typeof l === 'object' ? LINK_KINDS.find((k) => k.kind === l.kind) : undefined
      if (!known || typeof l.to !== 'string' || !l.to || l.to.length > ID_MAX || seen.has(l.to)) return []
      seen.add(l.to)
      return [{ from: d.id as TypeRelation['from'], kind: known.kind as KnownKind, to: l.to as TypeRelation['to'], here: linkLabel(known.kind), there: kept(l.there, OWN_TYPE_NAME_MAX) || plural, ...(l.must === true ? { expected: true } : {}) }]
    })
    .slice(0, OWN_LINKS_MAX)
}

// The doc as a type: the plainest abilities, its fields in its panel, its colour one of the six own tones.
export function ownTypeDef(d: CardTypeDoc): CardTypeDef {
  // Its name as typed (`CRM`, `Partner`), compared by `norm` wherever names meet.
  const name = kept(d.name, OWN_TYPE_NAME_MAX) || 'card'
  // Those it is given come after its own; an own one under one of their keys (a crafted doc) gives way.
  const plan = planKeysOf(d.plan)
  const planned = plan.length > 0
  const tested = d.tested === true
  const judged = d.judged === true
  const given = givenFields(d)
  const mine = fieldsOf(d).filter((f) => !given.some((g) => g.key === f.key))
  const fields = [...mine, ...given]
  const list = listOf(d)
  // Like a competitor, it lists its features as one does (D-525); its face shows those, its own list its panel alone.
  const matched = matchedListOf(d.role)
  const plural = kept(d.plural, OWN_TYPE_NAME_MAX) || pluralOf(name)
  const stage = stageOf(d.stage, fields) ?? (tested ? TESTED_STAGE : undefined)
  const counts = countsOf(d.counts)
  return {
    id: d.id as CardTypeDef['id'],
    name,
    plural,
    tone: `var(--type-${toneOf(d.tone)})`,
    icon: isTypeIcon(d.icon) ? d.icon : 'star',
    letter: letterOf(d.letter),
    meaning: kept(d.meaning, OWN_TYPE_MEANING_MAX),
    ...((TYPE_ROLES as readonly unknown[]).includes(d.role) ? { role: d.role as TypeRole } : {}),
    ...(isBundleId(d.bundle) ? { bundle: d.bundle } : {}),
    placeholder: kept(d.question, OWN_TYPE_ASK_MAX) || `Which ${inText(name)}?`,
    notesHint: kept(d.hint, OWN_TYPE_ASK_MAX) || 'What the source says, and where.',
    fields,
    lists: [...(matched ? [matched] : []), ...(list ? [{ key: OWN_LIST, label: list.many.toLowerCase(), one: list.one, many: list.many, fields: list.fields, ...(list.groupBy ? { groupBy: list.groupBy } : {}), ...(list.compares ? { compares: list.compares as AnyType } : {}), onFace: !matched }] : []), ...(judged ? [JUDGED_LIST] : [])],
    abilities: { status: tested, parts: d.parts === true, holds: d.holds === true, plan: planned, tags: true },
    // Its stage, the field said (D-536); a tested one with none said is where its status is, as the six's are.
    ...(stage ? { stage } : {}),
    // What its faces count (D-536).
    ...(counts.length ? { counts } : {}),
    // The status by the badge as a problem's, the plan where a feature's is: the priority there unless a status is, the
    // rest at the foot.
    // A stage with nothing else by the badge stands there itself (D-536), and not again as a row.
    // A field said to stand there (D-538 step 1.5) takes the stage's place, the stage then where it is said to show.
    face: faceOf(d, mine, tested, stage?.key),
    // Its fields, then its list and what it holds (§4.3: the type's own, then the abilities').
    panel: [...(tested ? (['status', 'evidence'] as const) : []), ...(planned ? [{ section: 'plan', fields: plan }] : []), ...(planned && d.holds !== true ? (['restsOn'] as const) : []), ...fieldSections(mine), ...(matched ? ([`list:${matched.key}`] as const) : []), ...(list ? ([`list:${OWN_LIST}`] as const) : []), ...(judged ? ([`list:${JUDGED_LIST.key}`] as const) : []), ...(d.holds === true ? (['holds'] as const) : []), ...(d.parts === true ? ([{ take: [{ kinds: ['part-of'], other: d.id as AnyType }] }, 'parts'] as const) : [])],
    otherLinks: 'links',
    relations: linksOf(d, plural),
  }
}

// Its face (§4.2): by the badge the status as a problem's, the plan's priority where a feature's is, else the field said,
// else its stage; rows; the foot the plan's, then the fields said; each shown field's look where it fits (looksFor), the
// plan's priority a word beside a status; wide when said (D-538 step 1.5).
function faceOf(d: CardTypeDoc, mine: readonly TypeField[], tested: boolean, stage: string | undefined): CardTypeDef['face'] {
  const plan = planOnFace(d.plan, tested)
  const said = tested || plan.head ? undefined : headField(d, mine)
  const head = tested ? 'validation' : (plan.head ?? said ?? stage)
  const rows = faceRows(d, head).filter((k) => mine.some((f) => f.key === k))
  const given = plan.foot
  const foot = [...given, ...footFields(d, mine, given.length)]
  const looks: Record<string, FaceLook> = tested && given.includes(PLAN_KEYS[0]) ? { [PLAN_KEYS[0]]: 'word' } : {}
  const at = (key: string) => (key === said ? 'head' : rows.includes(key) ? 'face' : foot.includes(key) ? 'foot' : undefined)
  for (const f of mine) {
    const look = lookOf(d, f.key)
    const place = at(f.key)
    if (look && place && looksFor(f.kind, place).includes(look)) looks[f.key] = look
  }
  const wide = !!d.face && typeof d.face === 'object' && d.face.wide === true
  return { ...(head ? { head } : {}), rows, foot, ...(Object.keys(looks).length ? { looks } : {}), ...(wide ? { wide } : {}) }
}

// A type's links as stored, read as the app reads them (linksOf: a crafted entry left out): what its changes start from,
// and what a file brings over.
export function storedLinks(d: CardTypeDoc): StoredLink[] {
  const def = ownTypeDef(d)
  return def.relations.map((r) => ({ to: r.to, kind: r.kind, ...(r.there !== def.plural ? { there: r.there } : {}), ...(r.expected ? { must: true } : {}) }))
}
