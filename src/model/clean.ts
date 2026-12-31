// Cleaning a workspace's docs into the shapes firestore.rules accepts (D-246), without Firebase (S3, D-312): moved out of
// io/bundle.ts (which re-exports all of it) so the ops' validate can use it in node.
import { isSixId } from './packs/founder'
import { stageOf, storedStage } from './stage'
import { countsOf } from './counts'
import { readDate, webAddress } from './values'
import { isBundleId } from './packs'
import { SHOT_SIDE_MAX, SHOT_WORDS_MAX, SHOTS_MAX } from './shots'
import { CARD_TYPES, PRIORITIES, VALIDATIONS, type AnyType } from './cards'
import { AVAILABILITIES, CARD_FIELDS, CELL_KINDS, COL_W, CONFIDENCES, CRITERION_SCORES, DOC_COLS, DOC_KINDS, DOC_LIMITS, EVIDENCE_KINDS, FIELDS, OWN_KINDS, TONES, TOTALS_AS, TOTALS_AT, UNFOLDS, STANCES, HEADING_SIZES, TEXT_SCALES, DOC_VIEWS, TIMELINE_ROWS, KANBAN_ROWS, BOX_TONES } from './shapes'
import { bytesOf as bytes } from './notes'
import { findType, typeDef, type CardTypeDef, type TypeField } from './cardTypes'
import { FACE_LOOKS } from './faceLooks'
import { norm } from './words'
import { BUNDLE_ID, isInstalled } from './installed'
import { comparesOf, fieldsMax, isOwnTypeId, OWN_FIELD_KINDS, ROW_FIELD_KINDS, pickedFrom, TYPE_TONES, FIELD_PLACES, OWN_LIST, givenFields, storedPlan, letterOf, TYPE_ROLES, ROW_NAME, storedLinks, TYPE_ICONS, type CardTypeDoc } from './ownTypes'
import { AUTHOR_NAME_MAX, AXIS_NOUN_MAX, BOX_NAMES_MAX, BOX_NAME_MAX, CANVAS_NAME_MAX, FOLDER_NAME_MAX, CATEGORY_MAX, CELL_NOTES_MAX, CELL_TEXT_MAX, CHECKS_MAX, CHECK_MAX, COL_NAME_MAX, CRITERION_MAX, EVIDENCE_TEXT_MAX, FACT_MAX, GLYPH_MAX, KANBAN_COLS_MAX, KICKER_MAX, LABELS_MAX, LIMIT_MAX, REGIONS_MAX, REGION_MAX, TAGS_MAX, TAG_MAX, LABEL_MAX, LINK_LABEL_MAX, LONG_TEXT_MAX, MATRIX_NAME_MAX, PIECE_NAME_MAX, SOURCE_MAX, STEP_LABEL_MAX, TABLE_COL_NAME_MAX, TASK_NOTES_MAX, TASK_TITLE_MAX, TITLE_MAX, UNIT_MAX, URL_MAX, ID_MAX, COL_KEY_MAX, OWN_TYPE_MEANING_MAX, OWN_TYPE_ASK_MAX, OWN_TYPE_NAME_MAX, OWN_TYPE_OPTION_MAX, OWN_TYPE_OPTIONS_MAX, OWN_TYPES_MAX, OWN_LIST_FIELDS_MAX, PACKAGE_MEMBERS_MAX, CHOICES_MAX, CHOICE_MAX } from './limits'
import { AUDIO_BYTES_MAX, FILE_BYTES_MAX, PEAKS_MAX, SITE_NAME_MAX, SPOKEN_LINES_MAX, SPOKEN_TEXT_MAX } from './limits'
import { wordsIn, type SpokenLine } from './writeOut'
import { FILE_TYPES, isFileKind } from './shapes'
import { newId } from './scales'
import { textMax } from './labels'
import { RULE_FIELDS } from './source'
import { CLIP_LEAST, CROP_LEAST, type Clip, type Crop } from './parts'
import { isOwnRef } from './cardFields'
import type { DocBody } from '../data/documents'

export type Raw = Record<string, unknown> & { id: string }

// A document (D-232): its summary with its content beside it.
// A file's document (D-425) names its bytes in the .zip: `file`, and its thumbnail `thumb` (under files/).
export type BundleDocument = Raw & { body?: DocBody; file?: string; thumb?: string }

// ---- Cleaning: a bundle is a file anyone could have edited, so every doc is rebuilt from known fields only, in the
// shapes firestore.rules accepts (change both together). Ids are new: `Ids` gives the new id of what a doc points at,
// or nothing when that didn't come over.

export type Ids = {
  // Cards of every type and competitor features.
  card: (old: unknown) => { id: string; type: AnyType | 'competitorFeature' } | undefined
  piece: (old: unknown) => string | undefined
  doc: (old: unknown) => string | undefined
  // Folders of documents (D-415); none in a file from before them.
  folder?: (old: unknown) => string | undefined
}

export function str(v: unknown, max: number): string | undefined {
  return typeof v === 'string' ? v.slice(0, max) : undefined
}
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)
const int = (v: unknown, min: number, max: number) => (Number.isInteger(v) && (v as number) >= min && (v as number) <= max ? (v as number) : undefined)
const oneOf = <T extends string | number>(v: unknown, values: readonly T[]) => (values.includes(v as T) ? (v as T) : undefined)
const yes = (v: unknown) => (v === true ? true : undefined)
const bool = (v: unknown) => (typeof v === 'boolean' ? v : undefined)
const list = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : [])
const strings = (v: unknown, max: number, len: number) => list(v, max).filter((t): t is string => typeof t === 'string').map((t) => t.slice(0, len))
// A card's tags, or a competitor's regions: each list and its items by their own limits.
const tags = (v: unknown, max = TAGS_MAX, len = TAG_MAX) => {
  const t = strings(v, max, len)
  return t.length ? t : undefined
}
// A size the rules take (> 0, ≤ 100000).
const size = (v: unknown) => {
  const n = num(v)
  return n !== undefined && n > 0 && n <= 100000 ? n : undefined
}
const obj = (v: unknown): Record<string, unknown> | undefined => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined)

// Drops undefined fields (Firestore refuses them).
function compact<T extends Record<string, unknown>>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>
}

const times = (d: Raw, now: number) => ({ createdAt: num(d.createdAt) ?? now, updatedAt: num(d.updatedAt) ?? now })

// Ids a setup gives its own entries (matrix.ts' newId): only safe ones are kept as they are.
const OWN_ID = /^[A-Za-z0-9_-]{1,40}$/
const ownId = (v: unknown) => (typeof v === 'string' && OWN_ID.test(v) ? v : newId())

// ---- Cards (cards.ts). `pieceId` and a package's members are added by the importer.

// A field's value kept by its kind, within its limit (D-499): a choice one of its options, choices a list of tags.
const fieldValue = (f: TypeField, v: unknown) =>
  f.kind === 'choice' ? oneOf(v, f.options ?? [])
  : f.kind === 'choices' ? tags(v, REGIONS_MAX, REGION_MAX)
  : f.kind === 'link' ? str(v, URL_MAX)
  : f.kind === 'long' ? str(v, LONG_TEXT_MAX)
  : str(v, FACT_MAX)

// One of Test an idea's six's cards as it is kept in `cards` (D-538 phase 4 step 4.5b), read from its type (D-499):
// its title, its notes as `body`, its own fields in `values` by kind; a status kept on top before where the rules take
// one (a type tested with evidence, or one with plan fields), until the move; its scored list (a feature's criteria).
export function cleanCard(type: AnyType, d: Raw, now: number) {
  const t = typeDef(type)
  const x = num(d.x)
  const y = num(d.y)
  if (x === undefined || y === undefined) return null
  const given = obj(d.values) ?? {}
  const values = compact(Object.fromEntries(t.fields.map((f) => [f.key, Object.hasOwn(given, f.key) ? (f.key === 'validation' ? oneOf(given[f.key], VALIDATIONS) : fieldValue(f, given[f.key])) : undefined])))
  return compact({
    type,
    title: str(d.title, TITLE_MAX) ?? '',
    x,
    y,
    tags: tags(d.tags),
    folded: yes(d.folded),
    // A holder's frame as drawn or resized (D-531): its size, its top-left its x and y.
    ...(t.abilities.holds ? { w: size(d.w), h: size(d.h) } : {}),
    // When it last moved to another stage (D-536).
    ...(t.stage ? { stageAt: num(d.stageAt) } : {}),
    body: str(d.body, LONG_TEXT_MAX),
    ...(t.abilities.status || t.abilities.plan ? { validation: oneOf(d.validation, VALIDATIONS) } : {}),
    values: Object.keys(values).length ? values : undefined,
    ...Object.fromEntries(t.lists.filter((l) => l.scored).map((l) => [l.key, criteria(d[l.key])])),
    ...times(d, now),
  })
}

// A field's key as the app makes it (ownTypes.ts' fieldKeyFor, `-2` on a repeat): kept whole or not at all, since a
// card's `values` name it (a key cut short leaves them pointing at nothing); never one Firestore refuses as a map key
// ('', `__x__`) or reads as a path (`a.b`).
const FIELD_KEY = /^[a-z0-9-]+$/
const fieldKey = (v: unknown) => (typeof v === 'string' && v.length <= ID_MAX && FIELD_KEY.test(v) ? v : undefined)

// Its fields read as places (D-538 phase 4): keys of its several-values fields, each once.
function placesClean(v: unknown, fields: readonly { key?: string; kind?: string }[]): string[] | undefined {
  const keys = fields.flatMap((f) => (f.key && f.kind === 'choices' && Array.isArray(v) && v.includes(f.key) ? [f.key] : []))
  return keys.length ? keys : undefined
}

// A workspace's own card type (D-502, ownTypes.ts): its id kept (`ct-…`, a name, never a pack's), the rest by its limits;
// a field with no usable key, or one whose key came before, left out.
export function cleanCardType(d: Raw, now: number) {
  // An own type's id, or one of Test an idea's six as a workspace writes it (D-538 phase 4 step 4.3).
  if (!(isOwnTypeId(d.id as string) || isSixId(d.id)) || !str(d.name, OWN_TYPE_NAME_MAX)?.trim() || !oneOf(d.tone, TYPE_TONES)) return null
  // What it is given (a plan's three, a status) is the type's: no field takes their keys.
  const plan = storedPlan(d.plan)
  const tested = yes(d.tested)
  const keys = new Set<string>(givenFields({ plan, tested }).map((f) => f.key))
  const fields = list(d.fields, fieldsMax({ plan, tested }))
    .map(obj)
    .flatMap((f) => {
      const key = f && fieldKey(f.key)
      const label = f && str(f.label, OWN_TYPE_NAME_MAX)?.trim()
      if (!f || !key || !label || keys.has(key)) return []
      keys.add(key)
      const kind = oneOf(f.kind, OWN_FIELD_KINDS) ?? 'text'
      // Several values may be given values to pick from, as a choice must be (D-538); none given, they're typed freely.
      const options = pickedFrom(kind) ? [...new Set(strings(f.options, OWN_TYPE_OPTIONS_MAX, OWN_TYPE_OPTION_MAX))] : undefined
      return [compact({ key, label, kind, options: kind === 'choice' || options?.length ? options : undefined, show: oneOf(f.show, FIELD_PLACES) })]
    })
  // Its list inside (phase 4.2): read as the app reads it (listOf), its fields as a type's are, never one keyed `name`.
  const l = obj(d.list)
  const lk = new Set<string>([ROW_NAME])
  const listFields = l
    ? (Array.isArray(l.fields) ? l.fields : [])
        .map(obj)
        .flatMap((f) => {
          const key = f && fieldKey(f.key)
          const label = f && str(f.label, OWN_TYPE_NAME_MAX)?.trim()
          if (!f || !key || !label || lk.has(key)) return []
          lk.add(key)
          // A row holds one value a field: never several (D-538).
          const kind = oneOf(f.kind, ROW_FIELD_KINDS) ?? 'text'
          return [compact({ key, label, kind, options: kind === 'choice' ? [...new Set(strings(f.options, OWN_TYPE_OPTIONS_MAX, OWN_TYPE_OPTION_MAX))] : undefined })]
        })
        .slice(0, OWN_LIST_FIELDS_MAX)
    : []
  const one = l && str(l.one, OWN_TYPE_NAME_MAX)?.trim()
  const group = l && listFields.find((f) => f.key === l.groupBy && f.kind === 'choice')?.key
  // Its links to other types (D-517), read as the app reads them; whether each type came over is cleanCardTypes'.
  const links = storedLinks({ id: d.id, name: d.name, plural: d.plural, tone: '', links: d.links } as CardTypeDoc)
  return compact({
    name: str(d.name, OWN_TYPE_NAME_MAX),
    plural: str(d.plural, OWN_TYPE_NAME_MAX),
    tone: oneOf(d.tone, TYPE_TONES),
    icon: oneOf(d.icon, TYPE_ICONS),
    meaning: str(d.meaning, OWN_TYPE_MEANING_MAX),
    fields: fields.length ? fields : undefined,
    // Each field's head in the panel (D-538), only for its fields, within OWN_TYPE_NAME_MAX.
    groups: groupsClean(d.groups, fields),
    // Its face (D-538 step 1.5): each kept field's look, as the app reads it, and a wide card.
    face: faceClean(d.face, fields),
    holds: yes(d.holds),
    parts: yes(d.parts),
    plan,
    tested,
    judged: yes(d.judged),
    role: oneOf(d.role, TYPE_ROLES),
    // Its letter, question and notes' hint (D-538 phase 4), as a bundle's file gives them.
    letter: letterOf(d.letter) || undefined,
    places: placesClean(d.places, fields),
    question: str(d.question, OWN_TYPE_ASK_MAX)?.trim() || undefined,
    hint: str(d.hint, OWN_TYPE_ASK_MAX)?.trim() || undefined,
    list: one ? compact({ one, many: str(l!.many, OWN_TYPE_NAME_MAX)?.trim() || undefined, fields: listFields.length ? listFields : undefined, groupBy: group, compares: comparesOf(l!.compares) }) : undefined,
    links: links.length ? links : undefined,
    bundle: isBundleId(d.bundle) ? d.bundle : undefined,
    // Its stage (D-536): read as the app reads it, against the fields kept, stored as it stores it.
    stage: stageClean(d.stage, fields),
    // What its faces count (D-536), as the app reads them; whether a type counted came over is cleanCardTypes'.
    counts: countsOf(d.counts).length ? countsOf(d.counts) : undefined,
    createdAt: num(d.createdAt) ?? now,
  })
}

function groupsClean(v: unknown, fields: readonly { key?: string }[]) {
  const given = obj(v)
  if (!given) return undefined
  const out = Object.fromEntries(fields.flatMap((f) => { const g = f.key ? str(given[f.key], OWN_TYPE_NAME_MAX)?.trim() : undefined; return g ? [[f.key!, g]] : [] }))
  return Object.keys(out).length ? out : undefined
}

function faceClean(v: unknown, fields: readonly { key?: string }[]) {
  const given = obj(v)
  if (!given) return undefined
  const looks = obj(given.looks)
  const kept = looks ? Object.fromEntries(fields.flatMap((f) => (f.key && oneOf(looks[f.key], FACE_LOOKS) ? [[f.key, looks[f.key] as string]] : []))) : {}
  const face = compact({ looks: Object.keys(kept).length ? kept : undefined, wide: yes(given.wide) })
  return Object.keys(face).length ? face : undefined
}

function stageClean(v: unknown, fields: readonly { key?: string; kind?: string; options?: readonly string[] }[]) {
  const stage = stageOf(v, fields.map((f) => ({ key: f.key ?? '', kind: f.kind ?? '', options: f.options })))
  return stage ? storedStage(stage.key, stage.values) : undefined
}

// A bundle installed, as a file brings it (D-538): its record as the rules take it, its ids only those that came over
// (`kept`: an id of a type there); who installed it is whoever brings the file in.
export function cleanInstalled(d: Raw, now: number, by: string, kept: (typeId: string) => boolean) {
  const ids = Object.fromEntries(Object.entries(obj(d.ids) ?? {}).filter(([k, v]) => typeof v === 'string' && FIELD_KEY.test(k) && kept(v)))
  const record = { version: d.version, owner: d.owner, ids, at: num(d.at) ?? now, by }
  return isInstalled(record) && BUNDLE_ID.test(String(d.id)) ? record : null
}

// A file's own types as they come over: each id once (the first), at most OWN_TYPES_MAX (as create_card_type holds),
// each cleaned; `skipped` counts the rest.
export function cleanCardTypes(list: readonly Raw[], now: number) {
  const types: { id: string; fields: NonNullable<ReturnType<typeof cleanCardType>> }[] = []
  let skipped = 0
  for (const d of list) {
    const fields = cleanCardType(d, now)
    if (!fields || types.length >= OWN_TYPES_MAX || types.some((t) => t.id === d.id)) skipped++
    else types.push({ id: d.id, fields })
  }
  // A link to a type that isn't there goes: the pack's are, a workspace's own only if it came over too.
  for (const { fields } of types) {
    const links = fields.links?.filter((k) => findType(k.to)?.fixed || types.some((t) => t.id === k.to))
    if (links?.length) fields.links = links
    else delete fields.links
    // So does a count of one (D-536).
    const counts = (fields.counts as { of?: string }[] | undefined)?.filter((c) => !c.of || findType(c.of)?.fixed || types.some((t) => t.id === c.of))
    if (counts?.length) fields.counts = counts as typeof fields.counts
    else delete fields.counts
  }
  return { types, skipped }
}

// One value of a workspace's own type's field, by its kind (D-502): a number a finite one (a number written as text
// read as one); a choice one of its options; text and long text a string, or a number kept from when the field was
// one (ownTypes.ts' SAFE_TURNS); several values a list of words, of its given values when it has them, each once (D-538);
// an address only an http or https one.
function ownValue(f: TypeField, v: unknown): string | number | string[] | undefined {
  if (f.kind === 'choices') {
    const out: string[] = []
    for (const w of strings(v, CHOICES_MAX, CHOICE_MAX)) {
      const word = f.options?.length ? f.options.find((o) => norm(o) === norm(w)) : w.trim()
      if (word && !out.some((x) => norm(x) === norm(word))) out.push(word)
    }
    return out.length ? out : undefined
  }
  if (f.kind === 'link') return webAddress(v) ?? undefined
  if (f.kind === 'date') return readDate(v) ?? undefined
  if (f.kind === 'number' || f.kind === 'money') {
    const n = typeof v === 'string' && v.trim() ? Number(v) : v
    return num(n)
  }
  if (f.kind === 'choice') return oneOf(v, f.options ?? [])
  return num(v) ?? str(v, LONG_TEXT_MAX)
}

// A card in the one `cards` collection (card-types.md §5.2). One of the six by cleanCard, from its type. A
// workspace's own type: what every card has, its type, and in `values` only its type's fields (`own`, ownTypeDef of
// the type as it came over), each by its kind; with no such type, nothing.
export function cleanOwnCard(d: Raw, now: number, own?: CardTypeDef) {
  if (isSixId(d.type)) return cleanCard(d.type as AnyType, d, now)
  const x = num(d.x)
  const y = num(d.y)
  if (x === undefined || y === undefined || !isOwnTypeId(d.type as string) || !own || own.id !== d.type) return null
  const given = obj(d.values) ?? {}
  const values = own.fields.flatMap((f) => {
    const v = Object.hasOwn(given, f.key) ? ownValue(f, given[f.key]) : undefined
    return v === undefined || v === '' ? [] : [[f.key, v] as const]
  })
  return compact({
    type: d.type as string,
    title: str(d.title, TITLE_MAX) ?? '',
    x,
    y,
    tags: tags(d.tags),
    folded: yes(d.folded),
    body: str(d.body, LONG_TEXT_MAX),
    values: values.length ? Object.fromEntries(values) : undefined,
    // A type that holds cards keeps its members (their ids; import maps them, importWorkspace.ts).
    // A judged type's must-haves (D-538), as a feature's are.
    criteria: own.lists.some((l) => l.scored) ? criteria(d.criteria) : undefined,
    memberIds: own.abilities.holds && Array.isArray(d.memberIds) ? strings(d.memberIds, PACKAGE_MEMBERS_MAX, ID_MAX) : undefined,
    // Its frame as drawn or resized (D-531).
    w: own.abilities.holds ? size(d.w) : undefined,
    h: own.abilities.holds ? size(d.h) : undefined,
    ...times(d, now),
  })
}

// A row of a workspace's own type's list (phase 4.2, `items` with `list: 'rows'`), as an import keeps it: its name
// (never blank: the rules' validRow refuses one) and, in `values`, only its list's fields, each by its kind. Its card is
// the caller's (a new id). Null with no name or no list.
export function cleanListRow(d: Raw, now: number, list?: { fields?: readonly TypeField[] }) {
  const given = obj(d.values) ?? {}
  const name = str(given[ROW_NAME], TITLE_MAX)?.trim()
  if (!list || !name) return null
  const values = (list.fields ?? []).flatMap((f) => {
    const v = Object.hasOwn(given, f.key) && f.key !== ROW_NAME ? ownValue(f, given[f.key]) : undefined
    return v === undefined || v === '' ? [] : [[f.key, v] as const]
  })
  return { list: OWN_LIST, values: { ...Object.fromEntries(values), [ROW_NAME]: name }, ...times(d, now) }
}
// Which card a row is matched to (D-538), an id as the rules take it; the caller maps it to its new id.
export const rowOurs = (d: Raw) => (typeof d.ours === 'string' && d.ours.length <= ID_MAX ? d.ours : undefined)

// A feature's must-haves (D-133): ids kept as they are (the cells' scores refer to them), only safe ones.
const CRITERION_ID = /^[a-z0-9]{1,16}$/
function criteria(v: unknown) {
  const out = list(v, 8)
    .map(obj)
    .filter((c): c is Record<string, unknown> => !!c && typeof c.id === 'string' && CRITERION_ID.test(c.id))
    .map((c) => ({ id: c.id as string, text: str(c.text, CRITERION_MAX) ?? '' }))
  return out.length ? out : undefined
}

function scores(v: unknown) {
  const o = obj(v)
  if (!o) return undefined
  const kept = Object.entries(o).filter(([id, s]) => CRITERION_ID.test(id) && oneOf(s, CRITERION_SCORES)).slice(0, 8)
  return kept.length ? Object.fromEntries(kept) : undefined
}

// ---- What hangs off the cards

export function cleanCompetitorFeature(d: Raw, now: number) {
  return compact({
    name: str(d.name, TITLE_MAX) ?? '',
    description: str(d.description, LONG_TEXT_MAX),
    category: str(d.category, CATEGORY_MAX),
    availability: oneOf(d.availability, AVAILABILITIES),
    url: str(d.url, URL_MAX),
    ...times(d, now),
  })
}

export function cleanComparison(d: Raw, now: number) {
  return compact({ criteria: scores(d.criteria), updatedAt: num(d.updatedAt) ?? now })
}

// One piece of evidence (D-137), without its card.
export function cleanEvidence(d: Raw, now: number, ids: Pick<Ids, 'doc'>) {
  const text = str(d.text, EVIDENCE_TEXT_MAX)?.trim()
  const kind = oneOf(d.kind, EVIDENCE_KINDS)
  const stance = oneOf(d.stance, STANCES)
  if (!text || !kind || !stance) return null
  const date = typeof d.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : undefined
  // The recording it's from, with its moment; that recording not there, neither.
  const docId = d.docId === undefined ? undefined : ids.doc(d.docId)
  const t = docId && num(d.t) !== undefined && (d.t as number) >= 0 ? (d.t as number) : undefined
  return compact({ text, kind, stance, source: str(d.source, SOURCE_MAX), url: str(d.url, URL_MAX), date, docId, t, ...times(d, now) })
}

// A link, without its ends; bend points in an older file are left out (D-292).
export function cleanEdge(d: Raw) {
  const kind = str(d.kind, 40)
  if (!kind) return null
  return compact({ kind, label: str(d.label, LINK_LABEL_MAX) })
}

// ---- Text (labels.ts), without its space

export function cleanLabel(d: Raw, now: number) {
  const x = num(d.x)
  const y = num(d.y)
  if (x === undefined || y === undefined) return null
  const kind = oneOf(d.kind, ['title', 'section', 'sticky'] as const)
  const w = size(d.w)
  const h = size(d.h)
  // A section without a size isn't one (rules).
  if (kind === 'section' && (!w || !h)) return null
  const sizeName = oneOf(d.size, [...HEADING_SIZES, 'note'] as const)
  return compact({
    text: kind === 'title' ? '' : (str(d.text, textMax({ kind, size: sizeName })) ?? ''),
    x,
    y,
    kind,
    size: sizeName,
    color: str(d.color, 20),
    bold: yes(d.bold),
    italic: yes(d.italic),
    caps: yes(d.caps),
    rotate: oneOf(d.rotate, [90, -90] as const),
    kicker: str(d.kicker, KICKER_MAX),
    side: kind === 'section' && d.side === 'left' ? ('left' as const) : undefined,
    scale: oneOf(d.scale, TEXT_SCALES),
    uid: kind === 'sticky' ? str(d.uid, ID_MAX) : undefined,
    author: kind === 'sticky' ? str(d.author, AUTHOR_NAME_MAX) : undefined,
    folded: kind === 'sticky' ? yes(d.folded) : undefined,
    w,
    h: kind === 'section' || kind === 'sticky' ? h : undefined,
    ...times(d, now),
  })
}

// ---- Pieces (pieces.ts): their setups point at cards, planes and documents, all given their new ids here.

const PIECE_KINDS = ['plane', 'matrix', 'table', 'documents', 'media', 'kanban', 'timeline'] as const

// The part of a picture or a recording a piece shows (D-521), as firestore.rules takes it.
function cleanCrop(v: unknown): Crop | undefined {
  const [x, y, w, h] = ['x', 'y', 'w', 'h'].map((k) => num(obj(v)?.[k]) ?? -1)
  return x >= 0 && y >= 0 && w >= CROP_LEAST && h >= CROP_LEAST && x + w <= 1.001 && y + h <= 1.001 ? { x, y, w, h } : undefined
}
function cleanClip(v: unknown): Clip | undefined {
  const [start, end] = ['start', 'end'].map((k) => num(obj(v)?.[k]) ?? -1)
  return start >= 0 && end >= start + CLIP_LEAST && end <= 86400 ? { start, end } : undefined
}

export function cleanPiece(d: Raw, now: number, ids: Ids) {
  const kind = oneOf(d.kind, PIECE_KINDS)
  const x = num(d.x)
  const y = num(d.y)
  const w = size(d.w)
  const h = size(d.h)
  if (!kind || x === undefined || y === undefined || !w || !h) return null
  const docId = kind === 'media' ? ids.doc(d.docId) : undefined
  // A document on its own that didn't come over (someone else's private one) shows nothing.
  if (kind === 'media' && !docId) return null
  const lens = kind === 'matrix' || kind === 'table'
  const matrix = kind === 'matrix' ? cleanMatrix(d.matrix, ids) : undefined
  const table = kind === 'table' ? cleanTable(d.table, ids) : undefined
  return compact({
    kind,
    x,
    y,
    w,
    h,
    name: str(d.name, PIECE_NAME_MAX)?.trim() || undefined,
    matrix,
    table,
    documents: kind === 'documents' ? cleanDocumentsSetup(d.documents) : undefined,
    kanban: kind === 'kanban' ? cleanKanban(d.kanban, ids) : undefined,
    timeline: kind === 'timeline' ? cleanTimeline(d.timeline) : undefined,
    docId,
    crop: kind === 'media' ? cleanCrop(d.crop) : undefined,
    clip: kind === 'media' ? cleanClip(d.clip) : undefined,
    stuckTo: lens || kind === 'kanban' || kind === 'timeline' ? ids.piece(d.stuckTo) : undefined,
    open: kind !== 'plane' ? bool(d.open) : undefined,
    ...times(d, now),
  })
}

type Item = { id: string; name?: string; cardType?: string; cardId?: string }

// Entries added by hand: a typed name, or a card (dropped when the card didn't come over).
function items(v: unknown, ids: Ids): Item[] {
  return list(v, 200).flatMap((raw) => {
    const i = obj(raw)
    if (!i) return []
    if (i.cardId !== undefined) {
      const card = ids.card(i.cardId)
      return card && card.type !== 'competitorFeature' ? [{ id: ownId(i.id), cardType: card.type, cardId: card.id }] : []
    }
    return [compact({ id: ownId(i.id), name: str(i.name, MATRIX_NAME_MAX) ?? '' }) as Item]
  })
}

// Cards taken out by hand (or shown open, D-249): only those that came over.
const hidden = (v: unknown, ids: Ids) => {
  const out = list(v, 200).flatMap((c) => ids.card(c)?.id ?? [])
  return out.length ? out : undefined
}

function steps(v: unknown) {
  return list(v, 9).flatMap((raw) => {
    const s = obj(raw)
    if (!s) return []
    return [{ id: str(s.id, 40) || newId(), glyph: str(s.glyph, GLYPH_MAX) ?? '', label: str(s.label, STEP_LABEL_MAX) ?? '', tone: oneOf(s.tone, TONES) ?? 'fg' }]
  })
}

// The other types an axis takes too: a workspace's own.
function alsoTypes(v: unknown) {
  const own = list(v, OWN_TYPES_MAX).filter((t) => typeof t === 'string' && isOwnTypeId(t))
  return own.length ? own : undefined
}

function cleanAxis(v: unknown, ids: Ids) {
  const a = obj(v) ?? {}
  const plane = a.plane === undefined ? undefined : (ids.piece(a.plane) ?? str(a.plane, ID_MAX))
  return compact({
    // One of the six, or a workspace's own (D-499 phase 8).
    type: oneOf(a.type, CARD_TYPES) ?? (typeof a.type === 'string' && isOwnTypeId(a.type) ? a.type : undefined),
    also: alsoTypes(a.also),
    plane,
    hide: hidden(a.hide, ids),
    items: items(a.items, ids),
    noun: str(a.noun, AXIS_NOUN_MAX),
    // Unfolded into what they're judged on (D-249); the cards shown open, those that came over.
    unfold: oneOf(a.unfold, UNFOLDS),
    open: hidden(a.open, ids),
  })
}

function cleanMatrix(v: unknown, ids: Ids) {
  const m = obj(v)
  if (!m) return undefined
  return compact({
    rows: cleanAxis(m.rows, ids),
    cols: cleanAxis(m.cols, ids),
    cell: oneOf(m.cell, CELL_KINDS) ?? 'scale',
    steps: steps(m.steps),
    unit: str(m.unit, UNIT_MAX),
    notRelevant: bool(m.notRelevant),
    confidence: bool(m.confidence),
    reading: bool(m.reading),
    totalsAt: oneOf(m.totalsAt, TOTALS_AT),
    totalsAs: oneOf(m.totalsAs, TOTALS_AS),
    marks: bool(m.marks),
  })
}

// Where a lens's rows (or a kanban's cards, D-268) come from (D-209): its rules, the planes they name and the cards
// hidden or added that came over.
function cleanSource(v: unknown, ids: Ids) {
  const rows = obj(v) ?? {}
  const rules = list(rows.rules, 12).flatMap((raw) => {
    const r = obj(raw)
    const field = isOwnRef(r?.field) ? r.field : oneOf(r?.field, RULE_FIELDS)
    if (!r || !field) return []
    let values = strings(r.values, 50, 200)
    // A plane rule names planes: only those that came over.
    if (field === 'plane') values = values.flatMap((p) => ids.piece(p) ?? [])
    return [compact({ field, not: yes(r.not), values, auto: yes(r.auto) })]
  })
  return compact({ rules, hide: hidden(rows.hide, ids), items: items(rows.items, ids) })
}

function cleanTable(v: unknown, ids: Ids) {
  const t = obj(v)
  if (!t) return undefined
  const cols = list(t.cols, 30).flatMap((raw) => {
    const c = obj(raw)
    if (!c) return []
    const width = num(c.width)
    const kind = oneOf(c.kind, OWN_KINDS)
    return [
      compact({
        id: ownId(c.id),
        field: isOwnRef(c.field) ? c.field : oneOf(c.field, FIELDS),
        name: str(c.name, TABLE_COL_NAME_MAX),
        kind,
        steps: c.steps === undefined ? undefined : steps(c.steps),
        unit: str(c.unit, UNIT_MAX),
        width: width === undefined ? undefined : Math.round(Math.min(COL_W.max, Math.max(COL_W.min, width))),
      }),
    ]
  })
  const sort = obj(t.sort)
  const nameWidth = num(t.nameWidth)
  return compact({
    rows: cleanSource(t.rows, ids),
    manual: yes(t.manual),
    cols,
    sort: sort && typeof sort.col === 'string' ? compact({ col: sort.col.slice(0, ID_MAX), desc: yes(sort.desc) }) : undefined,
    pageSize: int(t.pageSize, 1, 1000),
    nameWidth: nameWidth === undefined ? undefined : Math.round(Math.min(COL_W.max, Math.max(COL_W.min, nameWidth))),
  })
}

// A documents list's setup (rules: these keys only).
function cleanDocumentsSetup(v: unknown) {
  const t = obj(v)
  const sort = obj(t?.sort)
  const kinds = strings(t?.kinds, DOC_KINDS.length, 20).filter((k) => (DOC_KINDS as readonly string[]).includes(k))
  return compact({
    view: oneOf(t?.view, DOC_VIEWS) ?? 'table',
    kinds: kinds.length ? kinds : undefined,
    sort: sort && oneOf(sort.col, DOC_COLS) ? compact({ col: sort.col as string, desc: bool(sort.desc) }) : undefined,
    pageSize: int(t?.pageSize, 1, 100),
  })
}

// A kanban's columns (D-251; rules: 1–12, these keys only); none left, it starts over.
// A timeline's setup (D-262): its rows.
function cleanTimeline(v: unknown) {
  return compact({ rows: oneOf(obj(v)?.rows, TIMELINE_ROWS) })
}

// What a deck's columns or rows come from: one of every card's fields, or a made type's by its reference.
const deckField = (v: unknown) => (isOwnRef(v) ? v : oneOf(v, CARD_FIELDS))

// Holding cards (D-268): which (its source) and the field its columns come from.
function cleanKanban(v: unknown, ids: Ids) {
  const seen = new Set<string>()
  const cols = list(obj(v)?.cols, KANBAN_COLS_MAX).flatMap((raw) => {
    const c = obj(raw)
    const name = str(c?.name, COL_NAME_MAX)?.trim()
    const id = ownId(c?.id)
    if (!c || !name || seen.has(id)) return []
    seen.add(id)
    const limit = num(c.limit)
    return [compact({ id, name, done: yes(c.done), limit: limit && limit >= 1 ? Math.min(LIMIT_MAX, Math.round(limit)) : undefined })]
  })
  const cards = oneOf(obj(v)?.holds, ['cards'] as const)
  return compact({
    cols: cols.length ? cols : [{ id: newId(), name: 'todo' }],
    rows: oneOf(obj(v)?.rows, KANBAN_ROWS),
    holds: cards,
    source: obj(v)?.source ? cleanSource(obj(v)!.source, ids) : undefined,
    colField: deckField(obj(v)?.colField),
    // Its rows and its boxes' names (D-269).
    rowField: deckField(obj(v)?.rowField),
    names: boxNames(obj(v)?.names),
  })
}

// A kanban's box names (D-269): a column, a row, a name (≤ 40) and a tone; none left, none.
function boxNames(v: unknown) {
  const out = list(v, BOX_NAMES_MAX).flatMap((raw) => {
    const n = obj(raw)
    const col = str(n?.col, COL_KEY_MAX)
    const row = str(n?.row, COL_KEY_MAX)
    const name = str(n?.name, BOX_NAME_MAX) ?? ''
    const tone = oneOf(n?.tone, BOX_TONES)
    return n && col !== undefined && row !== undefined && (name.trim() || tone) ? [compact({ col, row, name, tone })] : []
  })
  return out.length ? out : undefined
}

// A card on a plane besides its home (D-281), without the two (their new ids are the importer's).
export function cleanPlace(d: Raw, now: number) {
  const x = num(d.x)
  const y = num(d.y)
  if (x === undefined || y === undefined) return null
  return compact({ x, y, folded: yes(d.folded), createdAt: num(d.createdAt) ?? now })
}

// One of the workspace's canvases (D-302; D-394), without its id or who made it: a name, and its place in the order
// (one that lost its order goes first: the rules need a number).
export function cleanCanvas(d: Raw, now: number) {
  const name = typeof d.name === 'string' ? d.name.trim().slice(0, CANVAS_NAME_MAX) : ''
  if (!name) return null
  return { name, order: num(d.order) ?? 0, createdAt: num(d.createdAt) ?? now }
}

// A folder of documents (D-415), without the folder it's in (its new id is the importer's) and who made it.
export function cleanFolder(d: Raw, now: number) {
  const name = typeof d.name === 'string' ? d.name.trim().slice(0, FOLDER_NAME_MAX) : ''
  if (!name) return null
  return { name, ...times(d, now) }
}

// A piece's spot on a canvas besides its own (D-302), without the two (their new ids are the importer's).
export function cleanSpot(d: Raw, now: number) {
  const x = num(d.x)
  const y = num(d.y)
  if (x === undefined || y === undefined) return null
  return { x, y, createdAt: num(d.createdAt) ?? now }
}

// One of a kanban's tasks (D-251), without its kanban, its card or who made it; who it was given to stays behind (the
// people don't travel).
export function cleanTask(d: Raw, now: number) {
  const title = str(d.title, TASK_TITLE_MAX)?.trim()
  const order = num(d.order)
  if (!title || order === undefined) return null
  const checks = list(d.checks, CHECKS_MAX).flatMap((raw) => {
    const c = obj(raw)
    const text = str(c?.text, CHECK_MAX)
    return c && text ? [compact({ id: ownId(c.id), text, done: yes(c.done) })] : []
  })
  const day = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined)
  const due = day(d.due)
  // Its first day (D-304) travels too; `learned` only as `skip` (an evidence id would point into the old workspace).
  const start = day(d.start)
  const labels = [...new Set(list(d.labels, LABELS_MAX).flatMap((l) => str(l, LABEL_MAX)?.trim() || []))]
  const priority = oneOf(d.priority, PRIORITIES)
  return compact({ order, title, notes: str(d.notes, TASK_NOTES_MAX), start, due, checks: checks.length ? checks : undefined, labels: labels.length ? labels : undefined, priority, learned: d.learned === 'skip' ? ('skip' as const) : undefined, ...times(d, now) })
}

// One of a matrix's or a table's cells, without its matrix, row and column.
export function cleanCell(d: Raw, now: number) {
  const value = num(d.value) ?? str(d.value, CELL_TEXT_MAX)
  return compact({
    value,
    notes: str(d.notes, CELL_NOTES_MAX),
    notRelevant: bool(d.notRelevant),
    confidence: oneOf(d.confidence, CONFIDENCES),
    updatedAt: num(d.updatedAt) ?? now,
  })
}

// ---- Documents (documents.ts): a .md or a report, whose content travels with it. Images and PDFs are files in Storage,
// which needs the Blaze plan: not exported yet. The importer adds whose it is now.

// An image's, a PDF's or a recording's summary (D-425, D-519), its bytes named in the file (`file`, `thumb`): the importer uploads them and
// adds the paths. Null when it's broken or names no file.
// What is said in a recording (D-521), in order; none, nothing. How the writing went stays behind.
function cleanLines(body: unknown): { lines: SpokenLine[] } | null {
  const lines = list(obj(body)?.lines, SPOKEN_LINES_MAX)
    .map((l) => ({ t: num(obj(l)?.t) ?? -1, text: str(obj(l)?.text, SPOKEN_TEXT_MAX) ?? '', ...(obj(l)?.failed === true && { failed: true as const }) }))
    .filter((l) => l.t >= 0 && (l.text || 'failed' in l))
    .sort((a, b) => a.t - b.t)
  return lines.length ? { lines } : null
}

export function cleanFileDocument(d: BundleDocument, now: number, ids: Ids) {
  const kind = isFileKind(d.kind) ? d.kind : null
  const title = str(d.title, DOC_LIMITS.title)?.trim()
  const file = str(d.file, 400)
  if (!kind || !title || !file?.startsWith('files/')) return null
  const contentType = oneOf(d.contentType, FILE_TYPES[kind] as readonly string[])
  const body = kind === 'audio' ? cleanLines(d.body) : null
  if (!contentType) return null
  const summary = compact({
    kind,
    title,
    origin: oneOf(d.origin, ['upload', 'assistant'] as const) ?? 'upload',
    name: str(d.name, AUTHOR_NAME_MAX) || undefined,
    shared: d.shared === true,
    contentType,
    size: int(d.size, 0, kind === 'audio' ? AUDIO_BYTES_MAX : FILE_BYTES_MAX) ?? 0,
    duration: kind === 'audio' ? int(d.duration, 1, 1_000_000) : undefined,
    words: body ? wordsIn(body.lines) : undefined,
    peaks: kind === 'audio' && Array.isArray(d.peaks) ? d.peaks.slice(0, PEAKS_MAX).map((p) => int(p, 0, 100) ?? 0) : undefined,
    width: int(d.width, 1, 1_000_000),
    height: int(d.height, 1, 1_000_000),
    pages: int(d.pages, 1, 100_000),
    folderId: ids.folder?.(d.folderId),
    ...times(d, now),
  })
  const thumb = str(d.thumb, 400)
  return { summary, file, contentType, ...(body && { body }), ...(thumb?.startsWith('files/') && { thumb }) }
}

// A link (D-515): its address and what the site said of itself; its preview picture, when it had one, named in the
// file (`thumb`) for the importer to upload. Null when it's broken.
// One of its site's pictures over time (D-526), its files named in the .zip; null when it's broken.
function cleanShot(v: unknown) {
  const s = obj(v)
  const [file, thumb] = [str(s?.file, 400), str(s?.thumb, 400)]
  const [at, width, height] = [int(s?.at, 0, Number.MAX_SAFE_INTEGER), int(s?.width, 1, SHOT_SIDE_MAX), int(s?.height, 1, SHOT_SIDE_MAX)]
  if (!file?.startsWith('files/') || !thumb?.startsWith('files/') || at === undefined || !width || !height) return null
  const words = str(s?.words, SHOT_WORDS_MAX)
  return { at, by: oneOf(s?.by, ['site', 'person'] as const) ?? ('site' as const), name: str(s?.name, AUTHOR_NAME_MAX) ?? '', width, height, file, thumb, ...(words && { words }), ...(s?.covered === true && { covered: true as const }) }
}

export function cleanLinkDocument(d: BundleDocument, now: number, ids: Ids) {
  const url = str(d.url, URL_MAX)?.trim()
  if (d.kind !== 'link' || !url || !/^https?:\/\/\S+$/.test(url)) return null
  const summary = compact({
    kind: 'link' as const,
    title: str(d.title, DOC_LIMITS.title)?.trim() || url.slice(0, DOC_LIMITS.title),
    excerpt: str(d.excerpt, DOC_LIMITS.excerpt),
    origin: 'link' as const,
    name: str(d.name, AUTHOR_NAME_MAX) || undefined,
    shared: d.shared === true,
    size: 0,
    url,
    siteName: str(d.siteName, SITE_NAME_MAX),
    lookedAt: int(d.lookedAt, 0, Number.MAX_SAFE_INTEGER),
    // A video's length and shape (D-519).
    duration: int(d.duration, 1, 1_000_000),
    width: int(d.width, 1, 1_000_000),
    height: int(d.height, 1, 1_000_000),
    frameable: typeof d.frameable === 'boolean' ? d.frameable : undefined,
    folderId: ids.folder?.(d.folderId),
    ...times(d, now),
  })
  const thumb = str(d.thumb, 400)
  return { summary, shots: list(d.shots, 200).flatMap((s) => cleanShot(s) ?? []).sort((a, b) => b.at - a.at).slice(0, SHOTS_MAX), ...(thumb?.startsWith('files/') && { thumb }) }
}

export function cleanDocument(d: BundleDocument, now: number, ids: Ids) {
  const kind = oneOf(d.kind, ['markdown', 'report'] as const)
  const title = str(d.title, DOC_LIMITS.title)?.trim()
  const b = obj(d.body) ?? {}
  if (!kind || !title) return null
  const body: DocBody = kind === 'markdown' ? { text: str(b.text, DOC_LIMITS.text) ?? '' } : reportBody(b, ids)
  const summary = compact({
    kind,
    title,
    excerpt: str(d.excerpt, DOC_LIMITS.excerpt),
    origin: oneOf(d.origin, ['upload', 'assistant'] as const) ?? 'upload',
    // Whoever added it, by name (the importer's when the file has none).
    name: str(d.name, AUTHOR_NAME_MAX) || undefined,
    shared: d.shared === true,
    contentType: kind === 'markdown' ? ('text/markdown' as const) : undefined,
    size: bytes(kind === 'markdown' ? (body.text ?? '') : JSON.stringify(body)),
    words: kind === 'markdown' ? (body.text?.match(/\S+/g) ?? []).length : undefined,
    sections: kind === 'report' ? body.sections!.length : undefined,
    sources: kind === 'report' ? body.sources!.length : undefined,
    topic: str(d.topic, 500),
    model: str(d.model, 100),
    reportKind: kind === 'report' ? (oneOf(d.reportKind, ['research', 'chat', 'upload'] as const) ?? 'research') : undefined,
    folderId: ids.folder?.(d.folderId),
    ...times(d, now),
  })
  return { summary, body }
}

// A report's content within the rules' limits; the cards its implications name follow them.
function reportBody(b: Record<string, unknown>, ids: Ids): DocBody {
  const sources = list(b.sources, 200)
    .map((s) => ({ title: str(obj(s)?.title, 500) ?? '', url: str(obj(s)?.url, URL_MAX) ?? '' }))
    .filter((s) => /^https?:\/\//.test(s.url))
  const nums = (v: unknown) => list(v, 20).filter((n): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= sources.length)
  return {
    answer: str(b.answer, 4000) ?? '',
    sections: list(b.sections, 30).map((s) => ({
      question: str(obj(s)?.question, 1000) ?? '',
      points: list(obj(s)?.points, 40).map((p) => ({ text: str(obj(p)?.text, 2000) ?? '', sources: nums(obj(p)?.sources) })),
    })),
    implications: list(b.implications, 20).map((x) => ({
      text: str(obj(x)?.text, 2000) ?? '',
      items: list(obj(x)?.items, 20).flatMap((i) => ids.card(i)?.id ?? []),
    })),
    openQuestions: list(b.openQuestions, 30).map((q) => str(q, 2000) ?? ''),
    sources,
  }
}
