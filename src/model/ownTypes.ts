// A workspace's own card types (D-499 phase 2–3's first slice, docs/specs/card-types.md §5.1; built for the Catalyst
// demo, D-502): a `cardTypes/{id}` doc made by an owner, an editor or the agent (`create_card_type`), turned into the
// same CardTypeDef the Founder pack's six are, so the app asks it one way (cardTypes.ts' `findType`). Its cards live in
// the one `cards` collection (§5.2), their own fields in `values`. What it can do is the plainest: a title, notes, tags,
// links, its fields shown in its panel; no status, parts, list or members until later phases. Pure: no Firebase.
import type { CardTypeDef, TypeField } from './cardTypes'
import { flat, kept } from './words'
import { OWN_FACE_ROWS_MAX, OWN_TYPE_ID_MAX, OWN_TYPE_FIELDS_MAX, OWN_TYPE_MEANING_MAX, OWN_TYPE_NAME_MAX, OWN_TYPE_OPTIONS_MAX } from './limits'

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
const OWN_TYPE_ID = /^ct-[a-z0-9-]{1,40}$/ // tokens-ok: OWN_TYPE_ID_MAX, written into the pattern as firestore.rules does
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
  createdAt?: number
  createdBy?: string
  updatedAt?: number
}

// A field as stored: `show` says where it shows; a type with none said shows its first fields on the face (as D-502's
// types were made).
export type StoredField = { key: string; label: string; kind: string; options?: string[]; show?: FieldPlace }

// `Business partner` → `ct-business-partner`.
export function typeIdFor(name: string): string {
  const slug = flat(name)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `ct-${(slug || 'type').slice(0, OWN_TYPE_ID_MAX).replace(/-+$/, '')}`
}

// `Revenue source` → its field key `revenue-source`, a field's key never changing once made.
export const fieldKeyFor = (label: string) =>
  flat(label)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'field'

const toneOf = (t: string): OwnTone => ((OWN_TONES as readonly string[]).includes(t) ? (t as OwnTone) : 'chalk')

function fieldsOf(d: CardTypeDoc): TypeField[] {
  return (d.fields ?? []).slice(0, OWN_TYPE_FIELDS_MAX).flatMap((f) => {
    if (!f || typeof f.key !== 'string' || typeof f.label !== 'string') return []
    const kind = (OWN_FIELD_KINDS as readonly string[]).includes(f.kind) ? (f.kind as OwnFieldKind) : 'text'
    const options = kind === 'choice' ? (f.options ?? []).filter((o) => typeof o === 'string').slice(0, OWN_TYPE_OPTIONS_MAX) : undefined
    return [{ key: f.key, label: f.label, kind, ...(options ? { options } : {}) }]
  })
}

// The fields its card's face shows as rows: those said to (`show: 'face'`), else its first ones.
export function faceRows(d: CardTypeDoc): string[] {
  const fields = (d.fields ?? []).filter((f) => f && typeof f.key === 'string')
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

// The doc as a type: the plainest abilities, its fields in its panel, its colour one of the six own tones.
export function ownTypeDef(d: CardTypeDoc): CardTypeDef {
  const name = kept(d.name, OWN_TYPE_NAME_MAX) || 'card'
  const fields = fieldsOf(d)
  return {
    id: d.id as CardTypeDef['id'],
    name: name.toLowerCase(),
    plural: (kept(d.plural, OWN_TYPE_NAME_MAX) || `${name}s`).toLowerCase(),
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
    placeholder: `Which ${name.toLowerCase()}?`,
    notesHint: 'What the source says, and where.',
    fields,
    lists: [],
    abilities: { status: false, parts: false, holds: false, plan: false, tags: true },
    face: { rows: faceRows(d).filter((k) => fields.some((f) => f.key === k)), foot: [] },
    panel: fields.length ? [{ section: 'details', fields: fields.map((f) => f.key) }] : [],
    otherLinks: 'links',
    relations: [],
  }
}
