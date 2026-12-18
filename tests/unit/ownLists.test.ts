// A workspace's own type's list inside its cards (D-499 phase 4.2, docs/specs/card-types.md §3.3): switched on in the
// type, its rows made, changed and deleted as `items` (`list: 'rows'`), with their card, and when the list goes; its
// fields changed by the type's steps, what rows held following. Validated and projected as the real write.
import { describe, expect, it } from 'vitest'
import { counterIds } from '../../src/ops/newId'
import { validate } from '../../src/ops/validate'
import { project } from '../../src/ops/project'
import { buildBatch } from '../../src/ops/registry'
import { duplicatePlan } from '../../src/ops/cards'
import { OpsRefused, type OpCtx } from '../../src/ops/types'
import { findType } from '../../src/model/cardTypes'
import { withTypesOf } from '../../src/model/fromDocs'
import { cleanCardType } from '../../src/model/clean'
import { listOf, ownTypeDef } from '../../src/model/ownTypes'
import { OWN_LIST_ROWS_MAX } from '../../src/model/limits'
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

  // Phase 4's review (docs/reviews/card-types-phase4-review.md).
  const second = (ws0: OpCtx['ws'], ctx: OpCtx, rows: string[]) => {
    const plane = ws0.pieces.find((p) => p.kind === 'plane')!.id
    const made = buildBatch({ ...ctx, ws: ws0 }, [
      { op: 'update_card_type', args: { type: 'ct-supplier', add: [{ label: 'Size', kind: 'choice', options: ['a', 'b'] }, { label: 'City' }] } },
      { op: 'create_card', args: { type: 'ct-supplier', plane, title: 'Two', values: { Size: 'b', City: 'Berlin' }, handle: '$t' } },
      ...rows.map((name) => ({ op: 'create_list_row', args: { card: '$t', name } })),
    ])
    return { ws: project(ws0, made), two: made[1].ids.$t }
  }

  it("two cards merged: the kept one takes the other's rows, and its values where it has none (P4-01)", () => {
    const { ctx, ws: w0, card } = supplied()
    const { ws: w1, two } = second(w0, ctx, ['Brioche', 'Rye'])
    let ws = project(w1, buildBatch({ ...ctx, ws: w1 }, [{ op: 'update_card', args: { card, values: { City: 'Bonn' } } }]))
    const plans = buildBatch({ ...ctx, ws }, [{ op: 'merge_cards', args: { keep: card, merge: [two] } }])
    ok(plans, ws)
    ws = project(ws, plans)
    expect(ws.listRows?.map((r) => [r.cardId, r.values.name])).toEqual([[card, 'Croissant'], [card, 'Gouda'], [card, 'Brioche'], [card, 'Rye']])
    expect(ws.cards.find((c) => c.id === card)?.values).toEqual({ size: 'b', city: 'Bonn' })
  })

  it('a merge whose rows would pass what a list holds is refused; a list takes no more than its limit (P4-01, P4-09)', () => {
    const { ctx, ws: w0, card } = supplied()
    const { ws: w1, two } = second(w0, ctx, ['Brioche'])
    const full = { ...w1, listRows: [...w1.listRows!, ...Array.from({ length: OWN_LIST_ROWS_MAX - 2 }, (_, i) => ({ id: `full${i}`, cardId: card, list: 'rows' as const, values: { name: `R${i}` } }))] }
    expect(() => buildBatch({ ...ctx, ws: full }, [{ op: 'create_list_row', args: { card, name: 'One more' } }])).toThrow(/at most 200/)
    expect(() => buildBatch({ ...ctx, ws: full }, [{ op: 'merge_cards', args: { keep: card, merge: [two] } }])).toThrow(/at most 200/)
  })

  it('a choice renamed twice in one step, or renamed and dropped, leaves no card and no row on a dead value (P4-02)', () => {
    const { ctx, ws: w0, rows } = supplied()
    const { ws: w1, two } = second(w0, ctx, [])
    const after = (fields: object, listFields: object) => {
      const plans = buildBatch({ ...ctx, ws: w1 }, [{ op: 'update_card_type', args: { type: 'ct-supplier', choices: [{ key: 'size', ...fields }], listFields: { choices: [{ key: 'category', ...listFields }] } } }])
      ok(plans, w1)
      const ws = project(w1, plans)
      return [ws.cards.find((c) => c.id === two)?.values?.size, ws.listRows?.find((r) => r.id === rows[0])?.values.category]
    }
    const two2 = (a: string, b: string, c: string) => ({ rename: [{ from: a, to: b }, { from: b, to: c }] })
    expect(after(two2('b', 'x', 'y'), two2('bread', 'x', 'y'))).toEqual(['y', 'y'])
    expect(after({ rename: [{ from: 'b', to: 'x' }], drop: ['x'] }, { rename: [{ from: 'bread', to: 'x' }], drop: ['x'] })).toEqual([undefined, undefined])
    // Two values that trade names, through a third.
    const swap = (a: string, b: string) => ({ rename: [{ from: a, to: 'tmp' }, { from: b, to: a }, { from: 'tmp', to: b }] })
    expect(after(swap('a', 'b'), swap('cheese', 'bread'))).toEqual(['a', 'cheese'])
    // Renamed and back: nothing to write.
    expect(after(two2('b', 'x', 'b'), two2('bread', 'x', 'bread'))).toEqual(['b', 'bread'])
    // Dropped, then added again in the same step: what was dropped is still gone.
    expect(after({ drop: ['b'], add: ['b'] }, { drop: ['bread'], add: ['bread'] })).toEqual([undefined, undefined])
  })

  it('a card deleted since it was copied is pasted with its rows as they were (P4-18)', () => {
    const { ctx, ws: w0, card } = supplied()
    const copied = { cards: w0.cards.filter((c) => c.id === card), edges: [], rows: w0.listRows! }
    const ws = project(w0, buildBatch({ ...ctx, ws: w0 }, [{ op: 'delete', args: { ids: [card] } }]))
    const { plan, ids } = withTypesOf(ws, () => duplicatePlan({ ...ctx, ws }, { to: copied.cards[0].pieceId, source: copied }))
    ok([plan], ws)
    expect(project(ws, [plan]).listRows?.map((r) => [r.cardId, r.values.name])).toEqual([[ids[0], 'Croissant'], [ids[0], 'Gouda']])
  })

  it("the undo line counts the cards whose rows change, not the rows (P4-14)", () => {
    const { ctx, ws } = supplied()
    const [plan] = buildBatch({ ...ctx, ws }, [{ op: 'update_card_type', args: { type: 'ct-supplier', listFields: { drop: ['category'] } } }])
    expect(plan.writes.filter((w) => w.coll === 'items')).toHaveLength(2)
    expect(plan.label).toBe('change card type Supplier (rows changed on 1 card)')
  })

  it('a card holds neither itself nor a card that holds it (P4-15)', () => {
    const ctx = ctxOf()
    const plane = ctx.ws.pieces.find((p) => p.kind === 'plane')!.id
    const made = buildBatch(ctx, [
      { op: 'create_card_type', args: { name: 'Crew', meaning: 'Who does it.', holds: true } },
      { op: 'create_card', args: { type: 'ct-crew', plane, title: 'In', handle: '$in' } },
      { op: 'create_card', args: { type: 'ct-crew', plane, title: 'Mid', fields: { memberIds: ['$in'] }, handle: '$mid' } },
      { op: 'create_card', args: { type: 'ct-crew', plane, title: 'Out', fields: { memberIds: ['$mid'] }, handle: '$out' } },
    ])
    const ws = project(ctx.ws, made)
    const id = { in: made[1].ids.$in, out: made[3].ids.$out }
    const hold = (card: string, memberIds: string[]) => () => buildBatch({ ...ctx, ws }, [{ op: 'update_card', args: { card, fields: { memberIds } } }])
    expect(hold(id.in, [id.in])).toThrow(/itself/)
    expect(hold(id.in, [id.out])).toThrow(/holds it/)
    expect(hold(id.out, [id.in])).not.toThrow()
  })

  it('validate refuses a row on a card with no list, and a name too long (P4-16)', () => {
    const { ctx, ws, card } = supplied()
    const idea = ws.cards.find((c) => c.type === 'idea')!
    const row = (cardId: string, name: string) => validate([{ op: 'x', label: 'x', ids: {}, writes: [{ coll: 'items', id: 'r9', set: { cardId, list: 'rows', values: { name }, createdAt: T, updatedAt: T } }] }], ws, ctx.actor)
    expect(row(card, 'Rye')).toEqual({ ok: true })
    expect(JSON.stringify(row(idea.id, 'Rye'))).toMatch(/no list/)
    expect(JSON.stringify(row(card, 'x'.repeat(201)))).toMatch(/200/)
  })
})
