// Phase 8 (card-types.md §8): the app's lenses read a workspace's own types. Here the table (8.1): a made type's field
// as a read-only column and as a rule, its type by name, sorted as its kind sorts, named by the agent as `Type: Field`.
import { beforeAll, describe, expect, it } from 'vitest'
import { showOwnTypes } from '../../src/model/cardTypes'
import { ownTypeDef, type CardTypeDoc, type ListRow } from '../../src/model/ownTypes'
import { fieldFullName, fieldName, findOwnField, isOwnRef } from '../../src/model/cardFields'
import { fieldText, colName, sortedRows, type FieldCtx, type TableSetup } from '../../src/model/table'
import { choicesOf, rowsOf } from '../../src/model/source'
import { cleanPiece } from '../../src/model/clean'
import { columnFrom, rulesFrom } from '../../src/ops/table'
import { fixtureDocs, wsFrom, ALICE, T } from './fixtures/ws'
import { deckSetupFrom } from '../../src/ops/deck'
import { updateCardType } from '../../src/ops/cardTypes'
import { boxPatch, byColumn, columnsOf, heldCards, rowFields, sourceFor } from '../../src/model/kanbanCards'
import type { KanbanSetup } from '../../src/data/tasks'
import { entriesOf, nounOf, oneOf, unfoldOf, unfoldsInto, type Axis, type MatrixSetup } from '../../src/model/matrix'
import { choicesOn, keep, narrowing, START, type Filter } from '../../src/model/planeFilter'
import { cardTexts } from '../../src/model/cardName'
import { updateMatrix } from '../../src/ops/matrix'
import { updateCell } from '../../src/ops/lens'
import { deleteThings } from '../../src/ops/cards'
import { changeCardType } from '../../src/ops/retype'
import { isDelete, type OpCtx, type Plan } from '../../src/ops/types'
import type { Card } from '../../src/model/cards'

const REVENUE: CardTypeDoc = {
  id: 'ct-revenue', name: 'Revenue', tone: 'gold', createdAt: 1,
  fields: [
    { key: 'price', label: 'Price', kind: 'number' },
    { key: 'decision', label: 'Decision', kind: 'choice', options: ['open', 'go', 'no go'] },
  ],
}
const RISK: CardTypeDoc = { id: 'ct-risk', name: 'Risk', tone: 'lime', createdAt: 2, fields: [{ key: 'price', label: 'Price', kind: 'text' }] }
const card = (id: string, values: Record<string, unknown>, type = 'ct-revenue') => ({ id, type, title: id, pieceId: 'p', x: 0, y: 0, values }) as unknown as Card
const CARDS = [card('a', { price: 100, decision: 'no go' }), card('b', { price: 20, decision: 'open' }), card('c', {}), card('d', { price: 'high' }, 'ct-risk')]
const ctx: FieldCtx = { planes: () => [], proof: () => undefined }
const PRICE = 'ct-revenue:price' as const
const DECISION = 'ct-revenue:decision' as const

const opCtx = (): OpCtx => {
  const d = fixtureDocs()
  d.cardTypes = [REVENUE as never, RISK as never]
  const ws = wsFrom(d)
  let n = 0
  return { ws, actor: ALICE, now: T, newId: () => `n${n++}` }
}

beforeAll(() => showOwnTypes([REVENUE, RISK].map(ownTypeDef)))

describe('a made type’s field in a table', () => {
  it('reads its value, only from cards of its type; the type by its name', () => {
    expect(CARDS.map((c) => fieldText(ctx, c, PRICE))).toEqual(['100', '20', '', ''])
    expect(fieldText(ctx, CARDS[0], 'type')).toBe('Revenue')
    expect(colName({ id: 'x', field: PRICE })).toBe('Price')
    expect(fieldFullName(PRICE)).toBe('Revenue · Price')
  })
  it('sorts a number by its size and a choice by the order of its values, empty last either way', () => {
    const rows = rowsOf({ rules: [], items: [] }, CARDS)
    const by = (field: typeof PRICE | typeof DECISION, desc = false) =>
      sortedRows({ rows: { rules: [], items: [] }, cols: [{ id: 'x', field }], sort: { col: 'x', desc } } as TableSetup, rows, (r, f) => fieldText(ctx, r.card, f), new Map()).map((r) => r.key)
    expect(by(PRICE)).toEqual(['b', 'a', 'c', 'd'])
    expect(by(PRICE, true)).toEqual(['a', 'b', 'c', 'd'])
    expect(by(DECISION)).toEqual(['b', 'a', 'c', 'd'])
  })
  it('a rule on its choice narrows; one on a field that is gone narrows nothing', () => {
    expect(rowsOf({ rules: [{ field: DECISION, values: ['open'] }], items: [] }, CARDS).map((r) => r.key)).toEqual(['b'])
    expect(rowsOf({ rules: [{ field: 'ct-revenue:gone', values: ['open'] }], items: [] }, CARDS)).toHaveLength(4)
    expect(choicesOf(DECISION, [], []).map((c) => c.value)).toEqual(['open', 'go', 'no go'])
    expect(fieldName('ct-revenue:gone')).toMatch(/gone/)
  })
  it('keeps its place on import, a made-up reference refused', () => {
    expect(isOwnRef('ct-revenue:price')).toBe(true)
    for (const bad of ['ct-revenue', 'feature:price', 'ct-a:', 'ct-a:b.c', 7]) expect(isOwnRef(bad)).toBe(false)
    const p = cleanPiece({ kind: 'table', x: 0, y: 0, w: 500, h: 500, name: 't', table: { rows: { rules: [{ field: DECISION, values: ['open'] }], items: [] }, cols: [{ id: 'c1', field: PRICE }, { id: 'c2', field: 'ct-a:b.c', name: 'x' }] } } as never, T, { piece: (v: unknown) => v, card: (v: unknown) => v } as never) as { table?: TableSetup } | null
    expect(p?.table?.cols.map((c) => c.field)).toEqual([PRICE, undefined])
    expect(p?.table?.rows.rules[0].field).toBe(DECISION)
  })
})

describe('a deck by a made type’s choice', () => {
  const SIZE = 'ct-revenue:size' as const
  const SIZED: CardTypeDoc = { ...REVENUE, fields: [...REVENUE.fields!, { key: 'size', label: 'Size', kind: 'choice', options: ['S', 'L'] }] }
  const deck = (k: object) => ({ kanban: { cols: [], holds: 'cards', ...k } as unknown as KanbanSetup })
  beforeAll(() => showOwnTypes([SIZED, RISK].map(ownTypeDef)))

  it('holds its type’s cards, a column a value, no value first', () => {
    const held = heldCards(deck({ colField: DECISION }), CARDS)
    expect(held.map((c) => c.id)).toEqual(['a', 'b', 'c'])
    const cols = columnsOf(DECISION, held)
    expect(cols.map((c) => c.id)).toEqual(['-', 'open', 'go', 'no go'])
    expect([...byColumn(DECISION, cols, held)].map(([k, l]) => [k, l.map((c) => c.id)])).toEqual([['-', ['c']], ['open', ['b']], ['go', []], ['no go', ['a']]])
  })
  it('a drop writes the value, both fields at once; into no value, it clears', () => {
    expect(boxPatch(CARDS[1], DECISION, 'go', SIZE, 'L')).toEqual({ values: { decision: 'go', size: 'L' } })
    expect(boxPatch(CARDS[1], DECISION, '-', undefined, '')).toEqual({ values: { decision: null } })
    expect(boxPatch(CARDS[1], DECISION, 'open', undefined, '')).toBeNull()
    expect(boxPatch(CARDS[3], DECISION, 'go', undefined, '')).toBeNull()
    expect(boxPatch({ ...CARDS[1], type: 'feature' } as Card, 'impact', 'high', undefined, '')).toEqual({ fields: { impact: 'high' } })
  })
  it('a field that is gone, or a number, holds nothing', () => {
    for (const f of ['ct-revenue:gone', PRICE]) expect(heldCards(deck({ colField: f }), CARDS)).toEqual([])
  })
  it('rows only from the same cards’ fields; which cards follows the field', () => {
    expect(rowFields(DECISION)).toEqual([SIZE])
    expect(rowFields('effort')).toEqual(['status', 'impact', 'priority'])
    const features = { rules: [{ field: 'type' as const, values: ['feature'] }], items: [] }
    expect(sourceFor(DECISION, features).rules).toEqual([{ field: 'type', values: ['ct-revenue'] }])
    expect(sourceFor('impact', features)).toBe(features)
    expect(sourceFor(DECISION, { rules: [], items: [] }).rules).toEqual([])
  })
  it('the agent makes one by `Type: Field`, its cards unsaid', () => {
    const s = deckSetupFrom(opCtx(), 'create_piece', { holds: 'cards', col_field: 'Revenue: Decision' })
    expect(s).toMatchObject({ holds: 'cards', colField: DECISION, source: { rules: [{ field: 'type', values: ['ct-revenue'] }] } })
    const ctx = opCtx()
    showOwnTypes([SIZED, RISK].map(ownTypeDef))
    expect(() => deckSetupFrom(ctx, 'create_piece', { holds: 'cards', col_field: DECISION, row_field: 'impact' })).toThrow(/no card has both/)
  })
  it('a value written anew is followed by rules and box names', () => {
    const ctx = opCtx()
    const rule = { field: DECISION, values: ['open', 'go'] }
    const ws = { ...ctx.ws, pieces: [
      { id: 't1', kind: 'table', table: { rows: { rules: [rule], items: [] }, cols: [] } },
      { id: 'k1', kind: 'kanban', kanban: { cols: [], holds: 'cards', colField: DECISION, source: { rules: [rule], items: [] }, names: [{ col: 'open', row: '', name: 'x' }] } },
      { id: 'k2', kind: 'kanban', kanban: { cols: [], holds: 'cards', colField: 'status', names: [{ col: 'open', row: '', name: 'x' }] } },
    ] } as unknown as typeof ctx.ws
    const plan = updateCardType({ ...ctx, ws }, { type: 'ct-revenue', choices: [{ key: 'decision', rename: [{ from: 'open', to: 'Waiting' }] }] })
    const lens = plan.writes.filter((w) => w.coll === 'pieces') as unknown as { id: string; patch: Record<string, unknown> }[]
    expect(lens.map((w) => w.id)).toEqual(['t1', 'k1'])
    expect(lens[0].patch['table.rows']).toMatchObject({ rules: [{ values: ['Waiting', 'go'] }] })
    expect(lens[1].patch).toMatchObject({ 'kanban.source': { rules: [{ values: ['Waiting', 'go'] }] }, 'kanban.names': [{ col: 'Waiting' }] })
  })
})

describe('a matrix by a made type', () => {
  const LISTED: CardTypeDoc = { ...REVENUE, list: { one: 'need' } }
  const defs = () => showOwnTypes([LISTED, RISK].map(ownTypeDef))
  const row = (id: string, cardId: string, name: string, createdAt: number): ListRow => ({ id, cardId, list: 'rows', values: { name }, createdAt })
  const ROWS = [row('r2', 'a', 'second', 2), row('r1', 'a', 'first', 1), row('r3', 'd', 'not its type’s', 3)]
  const axis: Axis = { type: 'ct-revenue' as Axis['type'], items: [], unfold: 'list', open: ['a'] }
  // A workspace with the cards, their rows, and a matrix of them scored.
  const ctxWith = (rows: Axis) => {
    const ctx = opCtx()
    defs()
    const cell = (r: string) => ({ id: `m1_${r}_x`, matrixId: 'm1', row: r, col: 'x', value: 3, updatedAt: 1 })
    const matrix = { rows, cols: { items: [{ id: 'x', name: 'cost' }] }, cell: 'number', steps: [] } as MatrixSetup
    return { ...ctx, ws: { ...ctx.ws, cards: CARDS, listRows: ROWS, cardTypes: [LISTED, RISK], cells: [cell('a~r1'), cell('a~r2'), cell('a')], pieces: [{ id: 'm1', kind: 'matrix', name: 'M', x: 0, y: 0, w: 1, h: 1, matrix }] } } as unknown as OpCtx
  }
  beforeAll(defs)

  it('every card of the type, one open on its list in the order it was written', () => {
    expect(entriesOf(axis, CARDS, ROWS).map((e) => [e.key, e.name])).toEqual([['a', 'a'], ['a~r1', 'first'], ['a~r2', 'second'], ['b', 'b'], ['c', 'c']])
    expect(entriesOf({ ...axis, unfold: undefined }, CARDS, ROWS)).toHaveLength(3)
    expect([nounOf(axis), oneOf(axis, 'rows'), nounOf({ type: 'feature', items: [] })]).toEqual(['revenues', 'revenue', 'features'])
    expect([unfoldOf('feature'), unfoldOf('ct-revenue'), unfoldOf('ct-risk'), unfoldOf('ct-gone')]).toEqual(['criteria', 'list', undefined, undefined])
    expect(unfoldsInto('ct-revenue')).toBe('their needs')
  })
  it('the agent makes one by the type’s name; a type with no list can’t unfold, a package is no row', () => {
    const ctx = ctxWith(axis)
    const set = (rows: object) => updateMatrix(ctx, { id: 'm1', rows: rows as never }).writes[0] as unknown as { patch: Record<string, unknown> }
    expect(set({ type: 'Risk' }).patch).toMatchObject({ 'matrix.rows.type': 'ct-risk' })
    // Its list goes with the type that had it.
    expect(isDelete(set({ type: 'Risk' }).patch['matrix.rows.unfold'])).toBe(true)
    expect(set({ type: 'Revenue', unfold: true }).patch).toMatchObject({ 'matrix.rows.unfold': 'list' })
    expect(() => set({ type: 'Risk', unfold: true })).toThrow(/nothing to unfold into/)
    expect(() => set({ type: 'package' })).toThrow(/can't be a row/)
  })
  it('a scored card reads from its rows: a value of its own is refused, a row’s taken by name', () => {
    const ctx = ctxWith(axis)
    expect(() => updateCell(ctx, { id: 'm1', row: 'a', col: 'x', value: 1 })).toThrow(/reads from its list's rows/)
    expect((updateCell(ctx, { id: 'm1', row: 'a › first', col: 'x', value: 1 }).writes[0] as { id: string }).id).toBe('m1_a~r1_x')
  })
  it('a row deleted, the list switched off or the card made another type take the rows’ scores with them, no other', () => {
    const gone = (p: Plan) => p.writes.filter((w) => w.coll === 'cells' && 'del' in w && w.del).map((w) => w.id)
    const ctx = ctxWith(axis)
    expect(gone(deleteThings(ctx, { ids: ['r1'] }))).toEqual(['m1_a~r1_x'])
    expect(gone(updateCardType(ctx, { type: 'ct-revenue', list: null }))).toEqual(['m1_a~r1_x', 'm1_a~r2_x'])
    expect(gone(changeCardType(ctx, { card: 'a', to: 'ct-risk' })).sort()).toEqual(['m1_a~r1_x', 'm1_a~r2_x'])
  })
  it('keeps its type and its unfolding on import; a made-up type is dropped', () => {
    const clean = (type: string) => (cleanPiece({ kind: 'matrix', x: 0, y: 0, w: 500, h: 500, name: 'm', matrix: { rows: { ...axis, type }, cols: { items: [] }, cell: 'scale', steps: [] } } as never, T, { piece: (v: unknown) => v, card: (v: unknown) => v } as never) as { matrix?: MatrixSetup } | null)?.matrix?.rows
    expect(clean('ct-revenue')).toMatchObject({ type: 'ct-revenue', unfold: 'list' })
    expect(clean('video')?.type).toBeUndefined()
  })
})

describe('a plane’s filter by a made type’s choice', () => {
  beforeAll(() => showOwnTypes([REVENUE, RISK].map(ownTypeDef)))
  const pick = (choices: Filter['choices']) => [...keep(CARDS, [], { ...START, choices })]

  it('a column for each choice in use, with how many have each', () => {
    expect(choicesOn(CARDS).map((x) => [x.at.ref, x.values])).toEqual([[DECISION, [{ value: 'open', count: 1 }, { value: 'no go', count: 1 }]]])
    expect(choicesOn([CARDS[2], CARDS[3]])).toEqual([])
  })
  it('narrows that type’s cards only; none picked, or a field gone, narrows nothing', () => {
    expect(pick({ [DECISION]: ['open'] })).toEqual(['b', 'd'])
    expect(pick({ [DECISION]: ['open', 'no go'] })).toEqual(['a', 'b', 'd'])
    expect(pick({ [DECISION]: [] })).toHaveLength(4)
    expect(pick({ 'ct-revenue:gone': ['open'] })).toHaveLength(4)
    expect([narrowing(START), narrowing({ ...START, choices: { [DECISION]: ['open'], 'ct-revenue:gone': ['x'] } })]).toEqual([0, 1])
    expect([...keep(CARDS, [], { ...START, hide: ['ct-risk' as Card['type']] })]).toEqual(['a', 'b', 'c'])
  })
})

describe('the finder', () => {
  it('looks through a made type’s values and its list’s rows', () => {
    const texts = cardTexts(CARDS[0], [])
    expect(texts).toContainEqual(['decision', 'no go'])
    expect(texts).toContainEqual(['price', '100'])
  })
})

describe('the agent names it', () => {
  it('`Type: Field`, its label alone when one type has it, else which', () => {
    expect(findOwnField('Revenue: Price')).toMatchObject({ it: { ref: PRICE } })
    expect(findOwnField('decision')).toMatchObject({ it: { ref: DECISION } })
    expect(columnFrom(opCtx(), 'update_table', { field: 'Revenue: Price' })).toMatchObject({ field: PRICE })
    expect(() => columnFrom(opCtx(), 'update_table', { field: 'Price' })).toThrow(/several types/)
    expect(() => columnFrom(opCtx(), 'update_table', { field: 'Cost' })).toThrow(/isn't a card field/)
  })
  it('rules take a made type by name and its choice’s values', () => {
    expect(rulesFrom(opCtx(), 'update_table', [{ field: 'type', values: ['Revenue'] }, { field: 'Revenue: Decision', values: ['GO'] }])).toEqual([
      { field: 'type', values: ['ct-revenue'] },
      { field: DECISION, values: ['go'] },
    ])
    expect(() => rulesFrom(opCtx(), 'update_table', [{ field: 'Revenue: Price', values: ['1'] }])).toThrow(/isn't a rule/)
    expect(() => rulesFrom(opCtx(), 'update_table', [{ field: 'Revenue: Decision', values: ['maybe'] }])).toThrow(/isn't one of its values/)
  })
})
