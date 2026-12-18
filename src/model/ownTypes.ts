// A workspace's own card types (D-499 phase 2–3's first slice, docs/specs/card-types.md §5.1; built for the Catalyst
// demo, D-502): a `cardTypes/{id}` doc made by an owner, an editor or the agent (`create_card_type`), turned into the
// same CardTypeDef the Founder pack's six are, so the app asks it one way (cardTypes.ts' `findType`). Its cards live in
// the one `cards` collection (§5.2), their own fields in `values`. What it can do: a title, notes, tags, links, its fields
// shown in its panel, and, switched on (phase 4), holding cards as a package does (`holds`, its members in
// `memberIds`); no status or parts. Pure: no Firebase.
import type { CardTypeDef, TypeField } from './cardTypes'
import { flat, kept, norm } from './words'
import { ID_MAX, OWN_FACE_ROWS_MAX, OWN_TYPE_ID_MAX, OWN_TYPE_FIELDS_MAX, OWN_TYPE_MEANING_MAX, OWN_TYPE_NAME_MAX, OWN_TYPE_OPTION_MAX, OWN_TYPE_OPTIONS_MAX } from './limits'

// The colours a workspace's types take (D-499: six of their own, the six's stay theirs), as tokens (`--type-<tone>`).
export const OWN_TONES = ['gold', 'lime', 'fuchsia', 'sand', 'slate', 'chalk'] as const
export type OwnTone = (typeof OWN_TONES)[number]

// A field of a workspace's type: text, long text, a number, or a choice of a few values (§4.1's first kinds).
export const OWN_FIELD_KINDS = ['text', 'long', 'number', 'choice'] as const
export type OwnFieldKind = (typeof OWN_FIELD_KINDS)[number]

// The signs a type takes (D-499: one drawn set, shown only on its small card in the `+` menu); drawn by
// ui/primitives/TypeIcon.tsx. The Founder pack's six use some of them (people, warn, flag, bulb, box, stack).
export const TYPE_ICONS = ['star', 'coin', 'scale', 'flag', 'warn', 'box', 'truck', 'people', 'building', 'chart', 'target', 'beaker', 'calendar', 'bolt', 'leaf', 'key', 'shield', 'pin', 'chat', 'puzzle', 'bulb', 'stack'] as const
export type TypeIconName = (typeof TYPE_ICONS)[number]
export const isTypeIcon = (v: unknown): v is TypeIconName => (TYPE_ICONS as readonly unknown[]).includes(v)

// Where a field shows (§4.2): as a row on the card's face, or only in its panel.
export const FIELD_PLACES = ['face', 'panel'] as const
export type FieldPlace = (typeof FIELD_PLACES)[number]

// Its id: `ct-` and its name in small letters (`ct-partner`), so a pack's id is never taken (firestore.rules holds it).
const OWN_TYPE_ID = new RegExp(`^ct-[a-z0-9-]{1,${OWN_TYPE_ID_MAX}}$`)
export const isOwnTypeId = (id: string | null | undefined) => !!id && OWN_TYPE_ID.test(id)

// The collection every own type's cards are kept in (§5.2).
export const OWN_CARDS = 'cards'

// A `cardTypes/` doc as stored.
export type CardTypeDoc = {
  id: string
  name: string
  plural?: string
  tone: string
  icon?: string
  meaning?: string
  fields?: StoredField[]
  // It holds other cards as a package does (phase 4, §3.3): members picked in its panel, folded into it or laid out.
  holds?: boolean
  createdAt?: number
  createdBy?: string
  updatedAt?: number
}

// A field as stored: `show` says where it shows; a type with none said shows its first fields on the face (as D-502's
// types were made).
export type StoredField = { key: string; label: string; kind: string; options?: string[]; show?: FieldPlace }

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

const toneOf = (t: string): OwnTone => ((OWN_TONES as readonly string[]).includes(t) ? (t as OwnTone) : 'chalk')

// Its fields as read: only from a list, each with a key the app could have made (once) and a label, the label and a
// choice's values held to their limits on one line, a choice's value once. Anything else (a crafted write) is left out.
function fieldsOf(d: CardTypeDoc): TypeField[] {
  const seen = new Set<string>()
  return storedFields(d).flatMap((f) => {
    const label = kept(f.label, OWN_TYPE_NAME_MAX)
    if (!isFieldKey(f.key) || !label || seen.has(f.key)) return []
    seen.add(f.key)
    const kind = (OWN_FIELD_KINDS as readonly string[]).includes(f.kind) ? (f.kind as OwnFieldKind) : 'text'
    const options = kind === 'choice' ? optionsOf(f.options) : undefined
    return [{ key: f.key, label, kind, ...(options ? { options } : {}) }]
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

// The fields its card's face shows as rows: those said to (`show: 'face'`), else its first ones.
function faceRows(d: CardTypeDoc): string[] {
  const fields = storedFields(d).filter((f) => isFieldKey(f.key))
  const said = fields.some((f) => f.show)
  return (said ? fields.filter((f) => f.show === 'face') : fields).slice(0, OWN_FACE_ROWS_MAX).map((f) => f.key)
}

// A field's kind may turn only where every value it holds still reads (card-types.md §5.3, step 3.4): text and long
// text either way; a number or a choice into text. Any other change is a new field.
export const SAFE_TURNS: Record<OwnFieldKind, readonly OwnFieldKind[]> = { text: ['long'], long: ['text'], number: ['text', 'long'], choice: ['text', 'long'] }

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
const inText = (name: string) => name.split(' ').map((w) => (/^[A-Z0-9]{2,}$/.test(w) ? w : w.toLowerCase())).join(' ')

// The doc as a type: the plainest abilities, its fields in its panel, its colour one of the six own tones.
export function ownTypeDef(d: CardTypeDoc): CardTypeDef {
  // Its name as typed (`CRM`, `Partner`), compared by `norm` wherever names meet.
  const name = kept(d.name, OWN_TYPE_NAME_MAX) || 'card'
  const fields = fieldsOf(d)
  return {
    id: d.id as CardTypeDef['id'],
    name,
    plural: kept(d.plural, OWN_TYPE_NAME_MAX) || pluralOf(name),
    tone: `var(--type-${toneOf(d.tone)})`,
    icon: isTypeIcon(d.icon) ? d.icon : 'star',
    letter: '',
    // A canvas's picture draws it as a card with no letter of its own (summary.ts reads an unknown letter as an idea's).
    code: 'i',
    meaning: kept(d.meaning, OWN_TYPE_MEANING_MAX),
    fixed: false,
    collection: OWN_CARDS,
    titleKey: 'title',
    notesKey: 'body',
    placeholder: `Which ${inText(name)}?`,
    notesHint: 'What the source says, and where.',
    fields,
    lists: [],
    abilities: { status: false, parts: false, holds: d.holds === true, plan: false, tags: true },
    face: { rows: faceRows(d).filter((k) => fields.some((f) => f.key === k)), foot: [] },
    // Its fields, then what it holds (§4.3: the type's own, then the abilities').
    panel: [...(fields.length ? [{ section: 'details', fields: fields.map((f) => f.key) }] : []), ...(d.holds === true ? (['holds'] as const) : [])],
    otherLinks: 'links',
    relations: [],
  }
}
