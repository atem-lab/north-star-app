// The client's side of firestore.rules' read budget for own types (the card types' fix plan, P2b): a card made in, or
// turned into or out of, a workspace's own type costs the batch one read of its type (`typeThere`, `keepsType`), and a
// batch's rules read at most 20 documents. The ops' one batch refuses past OWN_TYPES_PER_BATCH types; an item's name is
// never blank (validItem), so the ops refuse one.
import { describe, expect, it } from 'vitest'
import { counterIds } from '../../src/ops/newId'
import { validate } from '../../src/ops/validate'
import { OpsRefused, type OpCtx, type Plan } from '../../src/ops/types'
import { createCard, deleteThings } from '../../src/ops/cards'
import { createCompetitorFeature, updateCompetitorFeature } from '../../src/ops/features'
import { OWN_TYPES_PER_BATCH } from '../../src/model/limits'
import { withTypesOf, type RawDoc } from '../../src/model/fromDocs'
import { ALICE, fixtureDocs, ID, T, wsFrom } from './fixtures/ws'

const NOW = T + 1000
const typesFor = (n: number): RawDoc[] => Array.from({ length: n }, (_, i) => ({ id: `ct-t${i}`, name: `T${i}`, tone: 'gold', createdAt: T }) as RawDoc)

function ctxWith(types: number, cards: RawDoc[] = []): OpCtx {
  const docs = fixtureDocs()
  docs.cardTypes = typesFor(types)
  docs.cards = [...(docs.cards ?? []), ...cards]
  return { ws: wsFrom(docs), actor: ALICE, now: NOW, newId: counterIds('new') }
}
const madeOf = (ctx: OpCtx, n: number): Plan[] => withTypesOf(ctx.ws, () => Array.from({ length: n }, (_, i) => createCard(ctx, { type: `ct-t${i}`, plane: ID.planeA, title: `C${i}`, handle: `$c${i}` })))

describe('own types in one batch (the 20 reads a batch may make)', () => {
  it('the budget leaves room under the rules\' 19 (20 reads less the workspace\'s doc)', () => {
    expect(OWN_TYPES_PER_BATCH).toBeLessThan(19)
    expect(OWN_TYPES_PER_BATCH).toBeGreaterThan(0)
  })

  it(`takes cards of ${OWN_TYPES_PER_BATCH} own types in one go`, () => {
    const ctx = ctxWith(OWN_TYPES_PER_BATCH + 1)
    expect(validate(madeOf(ctx, OWN_TYPES_PER_BATCH), ctx.ws, ctx.actor)).toEqual({ ok: true })
  })

  it('refuses cards of one more own type, with a why and a fix', () => {
    const ctx = ctxWith(OWN_TYPES_PER_BATCH + 1)
    const v = validate(madeOf(ctx, OWN_TYPES_PER_BATCH + 1), ctx.ws, ctx.actor)
    expect(v.ok).toBe(false)
    if (v.ok) return
    const e = v.errors.find((x) => /own types|types of its own/.test(x.message))
    expect(e?.message).toMatch(String(OWN_TYPES_PER_BATCH + 1))
    expect(e?.fix).toMatch(/two goes/)
  })

  it('counts many cards of one type once', () => {
    const ctx = ctxWith(1)
    const plans = withTypesOf(ctx.ws, () => Array.from({ length: OWN_TYPES_PER_BATCH + 3 }, (_, i) => createCard(ctx, { type: 'ct-t0', plane: ID.planeA, title: `C${i}`, handle: `$c${i}` })))
    expect(validate(plans, ctx.ws, ctx.actor)).toEqual({ ok: true })
  })

  it('counts a delete too: its undo makes the cards again, in one batch', () => {
    const n = OWN_TYPES_PER_BATCH + 1
    const cards = Array.from({ length: n }, (_, i) => ({ id: `own${i}`, type: `ct-t${i}`, title: `O${i}`, pieceId: ID.planeA, x: 2000 + i * 250, y: 2000, createdAt: T, updatedAt: T }) as RawDoc)
    const ctx = ctxWith(n, cards)
    const v = withTypesOf(ctx.ws, () => validate([deleteThings(ctx, { ids: cards.map((c) => c.id as string) })], ctx.ws, ctx.actor))
    expect(v.ok).toBe(false)
  })

  it('a card kept in its type costs nothing: moving cards of many own types is fine', () => {
    const n = OWN_TYPES_PER_BATCH + 2
    const cards = Array.from({ length: n }, (_, i) => ({ id: `own${i}`, type: `ct-t${i}`, title: `O${i}`, pieceId: ID.planeA, x: 2000 + i * 250, y: 2000, createdAt: T, updatedAt: T }) as RawDoc)
    const ctx = ctxWith(n, cards)
    const plan: Plan = { op: 'arrange', label: 'move', ids: {}, writes: cards.map((c) => ({ coll: 'cards' as const, id: c.id as string, patch: { x: 25, updatedAt: NOW } })) }
    expect(validate([plan], ctx.ws, ctx.actor)).toEqual({ ok: true })
  })
})

describe("a competitor's feature always has a name (the items rule)", () => {
  const refusedWith = (f: () => unknown, re: RegExp) => {
    try {
      f()
    } catch (e) {
      expect(e).toBeInstanceOf(OpsRefused)
      expect((e as OpsRefused).errors[0].message).toMatch(re)
      expect((e as OpsRefused).errors[0].fix.length).toBeGreaterThan(3)
      return
    }
    throw new Error('not refused')
  }
  const ctx = () => ({ ...ctxWith(0) })

  it('update_competitor_feature refuses a blank name', () => {
    for (const name of ['', '   ', null]) refusedWith(() => updateCompetitorFeature(ctx(), { feature: ID.cf1, fields: { name } }), /name/)
  })

  it('create_competitor_feature refuses a blank name', () => {
    refusedWith(() => createCompetitorFeature(ctx(), { competitor: ID.orderly, name: '  ' }), /name/)
    refusedWith(() => createCompetitorFeature(ctx(), { competitor: ID.orderly, name: '' }), /name/)
  })

  it('validate refuses a blank name written by hand', () => {
    const c = ctx()
    const v = validate([{ op: 'update_competitor_feature', label: 'x', ids: {}, writes: [{ coll: 'competitorFeatures', id: ID.cf1, patch: { name: ' ', updatedAt: NOW } }] }], c.ws, c.actor)
    expect(v.ok).toBe(false)
  })
})
