// Phase 8 (card-types.md §8): the app's lenses read a workspace's own types. Here the table (8.1): a made type's field
// as a read-only column and as a rule, its type by name, sorted as its kind sorts, named by the agent as `Type: Field`.
import { beforeAll, describe, expect, it } from 'vitest'
import { showOwnTypes } from '../../src/model/cardTypes'
import { ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { fieldFullName, fieldName, findOwnField, isOwnRef } from '../../src/model/cardFields'
import { fieldText, colName, sortedRows, type FieldCtx, type TableSetup } from '../../src/model/table'
import { choicesOf, rowsOf } from '../../src/model/source'
import { cleanPiece } from '../../src/model/clean'
import { columnFrom, rulesFrom } from '../../src/ops/table'
import { fixtureDocs, wsFrom, ALICE, T } from './fixtures/ws'
import type { OpCtx } from '../../src/ops/types'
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
