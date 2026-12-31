// A kanban holding cards (D-268, docs/specs/priorities.md): its columns are a field's values, and dropping a card in a
// column sets that value. Which cards: its source (the table's rules, D-209), only those the field applies to, and stuck
// to a plane (D-255) only that plane's unless set to every plane. A `no value` column first holds the cards with the field
// unset; dragged out of it, they're rated; dragged into it, the value goes.
//
// Rows (D-269): another field across the columns, `no value` on top, so the kanban becomes a grid of boxes (a column ×
// a row), dropping into one setting both fields. A card shows only when both fields apply to it.
import type { Template } from '../bundles/setups'
import { isOnPlane, type AnyType, type Card, type CardFields } from './cards'
import { ownTypes, plannedTypes, typeCan, typeOfRole, typesInOrder } from './cardTypes'
import type { Edge } from './edges'
import { byType, rowsOf, type Source } from './source'
import { fieldAt, isOwnRef, ownFields, ownValue, type DeckField } from './cardFields'
import { CARD_FIELDS } from './shapes'
import type { CardField, KanbanSetup } from '../data/tasks'
import type { Piece } from '../data/model'
import { confidenceFor, scoreOf } from './cardFacts'
import { isSixId } from './packs/founder'

// The column of cards with the field unset.
export const NO_VALUE = '-'

// A status is the validation of a type tested with evidence (D-137), else a type's own `status` field (a feature's,
// D-138); impact, effort and priority each type's field of that key. Read from the types (D-499): one list of values
// with the types that share it, in the flow's order.
const isValidated = (type: AnyType) => typeCan(type, 'status')
type Values = { values: readonly string[]; types: AnyType[] }
const valuesOf = (field: CardField): Values[] => {
  const out: Values[] = []
  for (const t of typesInOrder()) {
    const own = t.fields.find((f) => f.key === (field === 'status' && t.abilities.status ? 'validation' : field))
    if (!own?.options) continue
    const same = out.find((v) => v.values === own.options)
    if (same) same.types.push(t.id)
    else out.push({ values: own.options, types: [t.id] })
  }
  return out
}
const FIELD_VALUES: Record<CardField, Values[]> = { status: valuesOf('status'), impact: valuesOf('impact'), effort: valuesOf('effort'), priority: valuesOf('priority') }

// The same for any field a deck may stand on: a made type's choice (D-499 phase 8) has its own values and one type; one
// that is gone, or no choice any more, has none. Read each time, since a type may change. A value spelt as the `no
// value` column's own mark can't be a column.
const fieldValues = (field: DeckField): Values[] => {
  if (!isOwnRef(field)) {
    // A workspace's own type that is given the field (a plan's, D-523; a tested one's status, D-525) has the same values.
    const key = field === 'status' ? 'validation' : field
    const own = ownTypes().flatMap((t) => t.fields.filter((f) => f.given && f.key === key).map((f) => ({ id: t.id, options: f.options })))
    return own.length ? FIELD_VALUES[field].map((v) => ({ values: v.values, types: [...v.types, ...own.filter((o) => o.options === v.values).map((o) => o.id)] })) : FIELD_VALUES[field]
  }
  const at = fieldAt(field)
  return at?.field.kind === 'choice' ? [{ values: (at.field.options ?? []).filter((o) => o !== NO_VALUE), types: [at.type.id as AnyType] }] : []
}

// The types a field applies to, in the flow's order.
export const typesOfField = (field: DeckField): AnyType[] => [...new Set(fieldValues(field).flatMap((v) => v.types))]

// What a deck's columns may come from: every card's fields, then the choices of the workspace's own types; and what its
// rows may, beside columns of `col`: a field some card has both of.
export const deckFields = (): DeckField[] => [...CARD_FIELDS, ...ownFields(true).map((f) => f.ref)]
export const fieldsMeet = (a: DeckField, b: DeckField) => a !== b && typesOfField(a).some((t) => typesOfField(b).includes(t))
export const rowFields = (col: DeckField) => deckFields().filter((f) => fieldsMeet(col, f))

// The cards a deck takes once its columns come from `field`: its source as it is while its rule on types leaves one the
// field applies to; else that rule on the types it applies to, so the deck isn't left empty.
export function sourceFor(field: DeckField, source: Source): Source {
  const types = typesOfField(field)
  const at = source.rules.findIndex((r) => r.field === 'type' && !r.not && r.values.length)
  if (!types.length || at < 0 || types.some((t) => source.rules[at].values.includes(t))) return source
  return { ...source, rules: source.rules.map((r, i) => (i === at ? { ...r, values: types } : r)) }
}

// Which value a card has: its validation for a customer, problem or idea; the field itself otherwise.
export function valueOf(c: Card, field: DeckField): string | undefined {
  if (isOwnRef(field)) {
    const v = ownValue(c, field)
    return v === undefined ? undefined : String(v)
  }
  if (field === 'status') return isValidated(c.type) ? c.validation : c.status
  return c[field]
}

// `fields` every card's, `values` a made type's (null clears one).
export type BoxPatch = { fields?: Partial<CardFields>; values?: Record<string, string | null> }

// What dropping it in a column writes; null: nothing (the column isn't for its type, or it's there already).
function patchFor(c: Card, field: DeckField, col: string): BoxPatch | null {
  const value = col === NO_VALUE ? undefined : col
  if (value !== undefined && !fieldValues(field).some((v) => v.types.includes(c.type) && v.values.includes(value))) return null
  if (value === valueOf(c, field)) return null
  if (isOwnRef(field)) return { values: { [fieldAt(field)!.field.key]: value ?? null } }
  const key = field === 'status' && isValidated(c.type) ? 'validation' : field
  // One of Test an idea's six's is written by its field's name, which the op keeps in its values.
  if (!isSixId(c.type)) return { values: { [key]: value ?? null } }
  return { fields: { [key]: value } as Partial<CardFields> }
}

export type CardCol = {
  id: string
  name: string
  // The types it takes (a status column only its own types'); `no value` takes every type.
  types: AnyType[]
  // Finished (shipped, validated): its name green, as a kanban's finished column.
  done?: boolean
  // Ruled out (invalidated): its name magenta.
  out?: boolean
}

// Its columns: `no value`, then the values of the field, for the types of the cards it holds (a status kanban of
// features only shows the features' four; of ideas and features, both lists, the chain's first). Impact runs low → high
// across, high → low down (D-269: the best on top).
export function axisOf(field: DeckField, cards: Card[], down = false): CardCol[] {
  const types = new Set(cards.map((c) => c.type))
  // A made type's values are only words: none reads as finished or ruled out.
  const own = isOwnRef(field)
  const lists = fieldValues(field).filter((v, _, all) => all.length === 1 || !cards.length || v.types.some((t) => types.has(t)))
  const order = (values: readonly string[]) => (down && field === 'impact' ? [...values].reverse() : values)
  return [
    { id: NO_VALUE, name: 'no value', types: [...new Set(lists.flatMap((l) => l.types))] },
    ...lists.flatMap((l) => order(l.values).map((v) => ({ id: v, name: v, types: l.types, done: (!own && (v === 'shipped' || v === 'validated')) || undefined, out: (!own && v === 'invalidated') || undefined }))),
  ]
}
export const columnsOf = (field: DeckField, cards: Card[]) => axisOf(field, cards)
export const rowsOfField = (field: DeckField, cards: Card[]) => axisOf(field, cards, true)

// Whether a column or a row takes a card: `no value` any it holds; a value only its own types'.
export const takes = (at: CardCol | undefined, card: Card) => !!at && at.types.includes(card.type)

// The value a card sits under on an axis: its own, or `no value`.
export const placeOf = (c: Card, field: DeckField, axis: CardCol[]) => {
  const v = valueOf(c, field)
  return v && axis.some((a) => a.id === v) ? v : NO_VALUE
}

// The cards it holds: its source's cards the field applies to (and its rows' field, D-269; typed names left out: they
// aren't cards), stuck to a plane that plane's (D-303).
export function heldCards(piece: Pick<Piece, 'stuckTo'> & { kanban?: KanbanSetup }, cards: Card[]): Card[] {
  const k = piece.kanban
  const field = k?.colField ?? 'status'
  const row = rowFieldOf(k)
  const source: Source = k?.source ?? { rules: [], items: [] }
  const inCols = new Set(typesOfField(field))
  const inRows = row && new Set(typesOfField(row))
  return rowsOf(source, cards)
    .flatMap((r) => (r.card && inCols.has(r.card.type) && (!inRows || inRows.has(r.card.type)) ? [r.card] : []))
    .filter((c) => !piece.stuckTo || isOnPlane(c, piece.stuckTo))
}

// Its rows' field (D-269): none, or one that isn't its columns'.
export const rowFieldOf = (k: KanbanSetup | undefined) => (k?.rowField && k.rowField !== (k.colField ?? 'status') ? k.rowField : undefined)

// The cards in each column. No hand order (D-253): by score, best first (D-271: the suggested order's, `score`, unrated
// last), then by type in the chain's order, then by title.
type Score = (c: Card) => number | null
const sorted = (list: Card[], score?: Score) =>
  list.sort((a, b) => (score ? (score(b) ?? -1) - (score(a) ?? -1) : 0) || byType(a, b) || (a.title || '\uffff').localeCompare(b.title || '\uffff'))
export function byColumn(field: DeckField, cols: CardCol[], cards: Card[]) {
  const out = new Map<string, Card[]>(cols.map((c) => [c.id, []]))
  for (const c of cards) out.get(placeOf(c, field, cols))!.push(c)
  for (const list of out.values()) sorted(list)
  return out
}

// Each card's score (D-271), for sorting the boxes.
export function scorer(cards: Card[], edges: Edge[]): Score {
  const memo = new Map<string, number | null>()
  return (c) => {
    if (!memo.has(c.id)) memo.set(c.id, scoreOf(c, confidenceFor(c, cards, edges)?.level))
    return memo.get(c.id)!
  }
}

// The cards in each box (D-269), keyed `col|row` (row '' without rows).
export const boxKey = (col: string, row: string) => `${col}|${row}`
export function byBox(colField: DeckField, cols: CardCol[], rowField: DeckField | undefined, rows: CardCol[], cards: Card[], score?: Score) {
  const out = new Map<string, Card[]>()
  for (const c of cards) {
    const k = boxKey(placeOf(c, colField, cols), rowField ? placeOf(c, rowField, rows) : '')
    out.set(k, [...(out.get(k) ?? []), c])
  }
  for (const list of out.values()) sorted(list, score)
  return out
}

// What dropping a card in a box writes (both fields at once, one undo step); null: nothing changes. A box whose column
// or row doesn't take it is never offered.
export function boxPatch(c: Card, colField: DeckField, col: string, rowField: DeckField | undefined, row: string): BoxPatch | null {
  const a = patchFor(c, colField, col)
  const b = rowField ? patchFor(c, rowField, row) : null
  if (!a && !b) return null
  const fields = { ...a?.fields, ...b?.fields }
  const values = { ...a?.values, ...b?.values }
  return { ...(Object.keys(fields).length ? { fields } : {}), ...(Object.keys(values).length ? { values } : {}) }
}

// How sure we are of it, on its sheet: the one rule (D-271, cardFacts.ts); customers, problems, ideas: nothing.
export const sureOf = (c: Card, cards: Card[], edges: Edge[]) => confidenceFor(c, cards, edges)?.level

// The app's own setups for a new kanban (D-268): today's tasks first, priorities (D-271) last; a bundle's (features by
// status…) between them while it is installed (bundles/setups.ts, D-538 step 6).
export type KanbanTemplate = Template<Partial<KanbanSetup>>
const TASKS: KanbanTemplate = { key: 'tasks', name: 'tasks', hint: 'todo · doing · done; the team’s work', setup: () => ({}) }
// Priorities (D-138, D-271): what has a plan, effort across, impact down, the four corners named.
const PRIORITIES: KanbanTemplate = {
  key: 'priorities',
  name: 'priorities',
  hint: 'effort × impact; quick wins, big bets, fill-ins, money pits; a suggested order beside',
  setup: () => ({
    holds: 'cards',
    colField: 'effort',
    rowField: 'impact',
    // What's planned: the types with plan fields (features, packages and the workspace's own with a plan).
    source: { rules: [{ field: 'type', values: plannedTypes().map((t) => t.id) }], items: [] },
    names: [
      { col: 'S', row: 'high', name: 'quick wins', tone: 'good' },
      { col: 'L', row: 'high', name: 'big bets' },
      { col: 'S', row: 'low', name: 'fill-ins' },
      { col: 'L', row: 'low', name: 'money pits', tone: 'bad' },
    ],
  }),
}
export const DECK_APP: { first: KanbanTemplate[]; last: KanbanTemplate[] } = { first: [TASKS], last: [PRIORITIES] }
export const prioritiesSetup = PRIORITIES.setup
// Where a deck switched to cards starts (D-268): the features by their status, as it always did.
export const cardsStart = (): Required<Pick<KanbanSetup, 'holds' | 'colField' | 'source'>> => ({ holds: 'cards', colField: 'status', source: { rules: [{ field: 'type', values: [typeOfRole('build')!.id] }], items: [] } })

// Whether a kanban is set up as priorities (effort across, impact down): then its suggested order can show beside it.
export const isPriorities = (k: KanbanSetup | undefined) => k?.holds === 'cards' && (k.colField ?? 'status') === 'effort' && rowFieldOf(k) === 'impact'
