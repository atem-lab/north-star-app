// A workspace's own type's list inside its cards (D-499 phase 4.2, docs/specs/card-types.md §3.3): switched on in the
// type, its rows made, changed and deleted as `items` (`list: 'rows'`), with their card, and when the list goes; its
// fields changed by the type's steps, what rows held following. Validated and projected as the real write.
import { describe, expect, it } from 'vitest'
import { counterIds } from '../../src/ops/newId'
import { validate } from '../../src/ops/validate'
import { project } from '../../src/ops/project'
import { buildBatch } from '../../src/ops/registry'
import { OpsRefused, type OpCtx } from '../../src/ops/types'
import { findType } from '../../src/model/cardTypes'
import { withTypesOf } from '../../src/model/fromDocs'
import { cleanCardType } from '../../src/model/clean'
import { listOf, ownTypeDef } from '../../src/model/ownTypes'
import { ALICE, fixtureWs, T } from './fixtures/ws'

const ctxOf = (): OpCtx => ({ ws: fixtureWs(), actor: ALICE, now: T + 1000, newId: counterIds('new') })
const ok = (plans: ReturnType<typeof buildBatch>, ws: OpCtx['ws']) => expect(JSON.stringify(validate(plans, ws, ALICE))).toBe('{"ok":true}')

const SUPPLIER = {
  op: 'create_card_type',
  args: { name: 'Supplier', meaning: 'Who we buy from.', list: { one: 'product', fields: [{ label: 'Price', kind: 'number' }, { label: 'Category', kind: 'choice', options: ['bread', 'cheese'] }], groupBy: 'Category' } },
}

function supplied() {
  const ctx = ctxOf()
  const plane = ctx.ws.pieces.find((p) => p.kind === 'plane')!.id
  const made = buildBatch(ctx, [
    SUPPLIER,
    { op: 'create_card', args: { type: 'ct-supplier', plane, title: 'Bakery Lenz', handle: '$s' } },
    { op: 'create_list_row', args: { card: '$s', name: 'Croissant', values: { Price: '2,5', Category: 'bread' }, handle: '$r1' } },
    { op: 'create_list_row', args: { card: '$s', name: 'Gouda', values: { Category: 'cheese' }, handle: '$r2' } },
  ])
  ok(made, ctx.ws)
  const ws = project(ctx.ws, made)
  return { ctx, ws, card: made[1].ids.$s, rows: [made[2].ids.$r1, made[3].ids.$r2] }
}

describe("an own type's list inside", () => {
  it('a type made with a list: its rows read by name and fields, grouped by its choice', () => {
    const { ws, card, rows } = supplied()
    const def = withTypesOf(ws, () => findType('ct-supplier'))!
    expect(def.lists).toEqual([expect.objectContaining({ key: 'rows', one: 'product', many: 'products', groupBy: 'category', onFace: true })])
    expect(def.panel).toContain('list:rows')
    expect(ws.listRows?.map((r) => [r.id, r.cardId, r.values])).toEqual([
      [rows[0], card, { price: 2.5, category: 'bread', name: 'Croissant' }],
      [rows[1], card, { category: 'cheese', name: 'Gouda' }],
    ])
  })

  it('a row changed field by field, deleted by delete, and every row goes with its card', () => {
    const { ctx, ws: w0, card, rows } = supplied()
    let ws = w0
    const edit = buildBatch({ ...ctx, ws }, [{ op: 'update_list_row', args: { row: rows[0], name: 'Butter croissant', values: { Price: '' } } }])
    ok(edit, ws)
    ws = project(ws, edit)
    expect(ws.listRows?.find((r) => r.id === rows[0])?.values).toEqual({ category: 'bread', name: 'Butter croissant' })
    expect(() => buildBatch({ ...ctx, ws }, [{ op: 'update_list_row', args: { row: rows[0], values: { Category: 'wine' } } }])).toThrow(/isn't one of/)
    expect(() => buildBatch({ ...ctx, ws }, [{ op: 'update_list_row', args: { row: rows[0], name: '  ' } }])).toThrow(/needs a name/)
    ws = project(ws, buildBatch({ ...ctx, ws }, [{ op: 'delete', args: { ids: [rows[1]] } }]))
    expect(ws.listRows?.map((r) => r.id)).toEqual([rows[0]])
    ws = project(ws, buildBatch({ ...ctx, ws }, [{ op: 'delete', args: { ids: [card] } }]))
    expect(ws.listRows).toEqual([])
  })

  it("its fields changed by the type's steps: a dropped field leaves every row, a renamed value follows, a group by a dropped field goes", () => {
    const { ctx, ws: w0, rows } = supplied()
    let ws = w0
    const plans = buildBatch({ ...ctx, ws }, [{ op: 'update_card_type', args: { type: 'ct-supplier', listFields: { drop: ['price'], choices: [{ key: 'category', rename: [{ from: 'bread', to: 'Bread' }] }] } } }])
    ok(plans, ws)
    ws = project(ws, plans)
    expect(ws.listRows?.find((r) => r.id === rows[0])?.values).toEqual({ category: 'Bread', name: 'Croissant' })
    const def = withTypesOf(ws, () => findType('ct-supplier'))!
    expect(def.lists[0].fields?.map((f) => f.key)).toEqual(['category'])
    ws = project(ws, buildBatch({ ...ctx, ws }, [{ op: 'update_card_type', args: { type: 'ct-supplier', listFields: { drop: ['category'] } } }]))
    expect(withTypesOf(ws, () => findType('ct-supplier'))!.lists[0].groupBy).toBeUndefined()
    // A field may never be keyed as the row's name.
    ws = project(ws, buildBatch({ ...ctx, ws }, [{ op: 'update_card_type', args: { type: 'ct-supplier', listFields: { add: [{ label: 'Name' }] } } }]))
    expect(withTypesOf(ws, () => findType('ct-supplier'))!.lists[0].fields?.map((f) => f.key)).toEqual(['name-2'])
  })

  it('switched off, every row of its cards goes in the same step; switched on again, empty', () => {
    const { ctx, ws: w0 } = supplied()
    let ws = w0
    const off = buildBatch({ ...ctx, ws }, [{ op: 'update_card_type', args: { type: 'ct-supplier', list: null } }])
    ok(off, ws)
    expect(off[0].writes.filter((w) => w.coll === 'items' && w.del)).toHaveLength(2)
    ws = project(ws, off)
    expect(ws.listRows).toEqual([])
    expect(withTypesOf(ws, () => findType('ct-supplier'))!.lists).toEqual([])
    ws = project(ws, buildBatch({ ...ctx, ws }, [{ op: 'update_card_type', args: { type: 'ct-supplier', list: { one: 'item' } } }]))
    expect(withTypesOf(ws, () => findType('ct-supplier'))!.lists[0]).toEqual(expect.objectContaining({ one: 'item', many: 'items' }))
  })

  it('a card duplicated or pasted keeps its type, its values and its rows, new ones on the copy (phase 4.3)', () => {
    const { ctx, ws: w0, card } = supplied()
    const plane = ctx.ws.pieces.find((p) => p.kind === 'plane')!.id
    const plans = buildBatch({ ...ctx, ws: w0 }, [{ op: 'duplicate', args: { ids: [card], to: plane } }])
    ok(plans, w0)
    const ws = project(w0, plans)
    const copy = ws.cards.find((c) => c.id !== card && c.type === 'ct-supplier')!
    expect(copy.title).toBe('Bakery Lenz')
    const of = (id: string) => ws.listRows?.filter((r) => r.cardId === id).map((r) => r.values)
    expect(of(copy.id)).toEqual(of(card))
    expect(of(copy.id)).toHaveLength(2)
  })

  it('a card of a type with no list takes no rows; the six keep theirs their own way', () => {
    const { ctx, ws } = supplied()
    const idea = ws.cards.find((c) => c.type === 'idea')!
    expect(() => buildBatch({ ...ctx, ws }, [{ op: 'create_list_row', args: { card: idea.id, name: 'x' } }])).toThrow(OpsRefused)
  })

  it('a list written by hand is read safely, and import keeps it cleaned', () => {
    expect(listOf({ list: 'x' as never })).toBeNull()
    expect(listOf({ list: { many: 'x' } as never })).toBeNull()
    const odd = { one: 'Row', fields: [null, { key: 'name', label: 'Name', kind: 'text' }, { key: 'k', label: 'K', kind: 'weird' }, ...Array.from({ length: 9 }, (_, i) => ({ key: `f${i}`, label: `F${i}`, kind: 'text' }))], groupBy: 'k' }
    const read = listOf({ list: odd as never })!
    expect(read.fields.map((f) => f.key)).toEqual(['k', 'f0', 'f1', 'f2', 'f3', 'f4'])
    expect(read.groupBy).toBeUndefined()
    expect(ownTypeDef({ id: 'ct-a', name: 'A', tone: 'gold', holds: 'yes' as never }).abilities.holds).toBe(false)
    const clean = cleanCardType({ id: 'ct-a', name: 'A', tone: 'gold', list: odd }, 1)!
    expect(clean.list).toEqual({ one: 'Row', fields: [{ key: 'k', label: 'K', kind: 'text' }, ...Array.from({ length: 5 }, (_, i) => ({ key: `f${i}`, label: `F${i}`, kind: 'text' }))] })
  })
})
