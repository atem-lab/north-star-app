// A card's type changed (D-499 step 3.5): the same card, its fields carried over by label, the rest in its notes; its
// links, places, tasks and evidence told its new type; what can't change yet refused with why. Built on the fixture,
// moved (every card in `cards`), validated and projected as the real write.
import { describe, expect, it } from 'vitest'
import { counterIds } from '../../src/ops/newId'
import { validate } from '../../src/ops/validate'
import { project } from '../../src/ops/project'
import { buildBatch } from '../../src/ops/registry'
import { OpsRefused, type OpCtx } from '../../src/ops/types'
import { retype } from '../../src/model/retype'
import { ALICE, fixtureDocs, ID, T, wsFrom } from './fixtures/ws'

const moved = () => wsFrom(fixtureDocs())
const ctxOf = (ws = moved()): OpCtx => ({ ws, actor: ALICE, now: T + 1000, newId: counterIds('new') })
const REVENUE = { op: 'create_card_type', args: { name: 'Revenue', meaning: 'Where money comes from.', tone: 'slate', fields: [{ label: 'Amount', kind: 'text' }, { label: 'status', kind: 'choice', options: ['hoped', 'testing'] }] } }

describe('change_card_type', () => {
  it('a customer made a problem: its status carries over, its evidence, links, places and tasks follow, nothing goes to notes', () => {
    const ctx = ctxOf()
    const plans = buildBatch(ctx, [{ op: 'change_card_type', args: { card: ID.anna, to: 'problem' } }])
    expect(validate(plans, ctx.ws, ctx.actor)).toEqual({ ok: true })
    const ws = project(ctx.ws, plans)
    const anna = ws.cards.filter((c) => c.id === ID.anna)
    expect(anna).toHaveLength(1)
    expect(anna[0]).toMatchObject({ type: 'problem', title: 'Anna, café owner', validation: 'testing', tags: ['smb'], notes: 'Runs two cafés in Berlin.', pieceId: ID.planeA, x: 50, y: 50 })
    expect(ws.edges.find((e) => e.id === ID.e1)?.toType).toBe('problem')
    expect(ws.places.find((p) => p.cardId === ID.anna)?.type).toBe('problem')
    expect(ws.evidence.find((e) => e.nodeId === ID.anna)?.nodeType).toBe('problem')
    expect(ws.tasks.find((t) => t.id === ID.task1)?.cardType).toBe('problem')
  })

  it("a customer made a workspace's own type: a field of the same label and a value it offers carries over; evidence goes into the notes", () => {
    const ctx = ctxOf()
    let ws = project(ctx.ws, buildBatch(ctx, [REVENUE]))
    const r = retype(ws, ID.anna, 'ct-revenue')
    expect(r.ok && [r.carried, r.noted, r.evidence]).toEqual([['status'], [], { n: 1, into: 'notes' }])
    const plans = buildBatch({ ...ctx, ws }, [{ op: 'change_card_type', args: { card: ID.anna, to: 'ct-revenue' } }])
    expect(validate(plans, ws, ctx.actor)).toEqual({ ok: true })
    ws = project(ws, plans)
    const anna = ws.cards.find((c) => c.id === ID.anna)!
    expect(anna.type).toBe('ct-revenue')
    expect(anna.values).toEqual({ status: 'testing' })
    expect(anna.notes).toBe('Runs two cafés in Berlin.\n\nFor: Loses ~20 orders every morning')
    expect(ws.evidence.some((e) => e.nodeId === ID.anna)).toBe(false)
  })

  it("a card whose type is gone made an idea: its rows' values go into its notes by key, as its own do (P4-07)", () => {
    const d = fixtureDocs()
    d.cards = [{ id: 'lost1', type: 'ct-gone', pieceId: ID.planeA, title: 'Lenz', x: 0, y: 0, values: { deal: 'x' }, createdAt: T, updatedAt: T }] as never
    d.items = [{ id: 'row1', cardId: 'lost1', list: 'rows', values: { name: 'R1', price: 2, cat: 'a' }, createdAt: T }] as never
    const r = retype(wsFrom(d), 'lost1', 'idea')
    expect(r.ok && r.notes).toBe('deal: x\nrows:\n- R1 (price: 2, cat: a)')
  })

  it("a made type's card with a list made another type: its rows go into its notes, a line each, and the rows go (phase 4.3)", () => {
    const ctx = ctxOf()
    const SUPPLIER = { op: 'create_card_type', args: { name: 'Supplier', meaning: 'Who we buy from.', list: { one: 'product', fields: [{ label: 'Price', kind: 'number' }] } } }
    let ws = project(ctx.ws, buildBatch(ctx, [SUPPLIER, REVENUE]))
    const made = buildBatch({ ...ctx, ws }, [
      { op: 'create_card', args: { type: 'ct-supplier', plane: ID.planeA, title: 'Lenz', handle: '$s' } },
      { op: 'create_list_row', args: { card: '$s', name: 'Croissant', values: { Price: 2.5 } } },
      { op: 'create_list_row', args: { card: '$s', name: 'Gouda' } },
    ])
    ws = project(ws, made)
    const id = made[0].ids.$s
    const r = retype(ws, id, 'ct-revenue')
    expect(r.ok && [r.noted, r.notes, r.rows.length]).toEqual([['products'], 'products:\n- Croissant (Price: 2.5)\n- Gouda', 2])
    const plans = buildBatch({ ...ctx, ws }, [{ op: 'change_card_type', args: { card: id, to: 'ct-revenue' } }])
    expect(validate(plans, ws, ctx.actor)).toEqual({ ok: true })
    ws = project(ws, plans)
    expect(ws.listRows).toEqual([])
    expect(ws.cards.find((c) => c.id === id)?.notes).toBe('products:\n- Croissant (Price: 2.5)\n- Gouda')
  })

  it('an idea made a feature: its status (hypothesis) has no place there and goes into the notes', () => {
    const ctx = ctxOf()
    const plans = buildBatch(ctx, [{ op: 'change_card_type', args: { card: ID.preorder, to: 'feature' } }])
    const ws = project(ctx.ws, plans)
    const c = ws.cards.find((x) => x.id === ID.preorder)!
    expect(c.type).toBe('feature')
    expect(c.status).toBeUndefined()
    expect(c.notes).toBe('status: hypothesis')
  })

  it('a package made a workspace\'s own type that holds cards: its members and frame go with it; never one that holds none (D-531)', () => {
    const ctx = ctxOf()
    const d = fixtureDocs()
    d.packages = d.packages.map((p) => ({ ...p, w: 600, h: 400 })) as never
    let ws = wsFrom(d)
    ws = project(ws, buildBatch({ ...ctx, ws }, [{ op: 'create_card_type', args: { name: 'Release', meaning: 'What ships together.', holds: true } }]))
    const plans = buildBatch({ ...ctx, ws }, [{ op: 'change_card_type', args: { card: ID.pkg, to: 'ct-release' } }])
    expect(validate(plans, ws, ctx.actor)).toEqual({ ok: true })
    ws = project(ws, plans)
    expect(ws.cards.find((c) => c.id === ID.pkg)).toMatchObject({ type: 'ct-release', memberIds: [ID.qr, ID.loyalty], w: 600, h: 400 })
    const r = retype(ws, ID.pkg, 'idea')
    expect(!r.ok && r.why).toMatch(/can't/)
    const back = retype(ws, ID.anna, 'ct-release')
    expect(!back.ok && back.why).toMatch(/drawn round cards/)
  })

  it('refuses what would lose more than a value: a package, a card in one, a competitor with features, a matched feature, the same type', () => {
    const ctx = ctxOf()
    const why = (card: string, to: string) => {
      try {
        buildBatch(ctx, [{ op: 'change_card_type', args: { card, to } }])
      } catch (e) {
        expect(e).toBeInstanceOf(OpsRefused)
        return (e as OpsRefused).errors[0].message
      }
      throw new Error('not refused')
    }
    expect(why(ID.pkg, 'idea')).toMatch(/package/)
    expect(why(ID.loyalty, 'idea')).toMatch(/in a package/)
    expect(why(ID.orderly, 'idea')).toMatch(/1 feature listed/)
    expect(why(ID.anna, 'customer')).toMatch(/already/)
  })
})
