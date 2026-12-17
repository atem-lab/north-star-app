// The type list and safe reading (the card types fix plan's P1): a workspace's own types belong to the workspace in
// hand, never added up across workspaces, previews or deleted types; a card whose type is gone reads as an
// `unknown type` card and is never thrown on. The review's probes F1, F3, F8, F9, F11, G1, G2, the ghost and the
// stale list, each as a test.
import { afterEach, describe, expect, it } from 'vitest'
import { counterIds } from '../../src/ops/newId'
import { buildBatch } from '../../src/ops/registry'
import { project } from '../../src/ops/project'
import { validate } from '../../src/ops/validate'
import { OpsRefused, type OpCtx, type Plan } from '../../src/ops/types'
import { addableTypes, findType, forgetOwnTypes, overlayOwnTypes, ownTypes, showOwnTypes, typeDef, typeWord, UNKNOWN_WORD, withOwnTypes } from '../../src/model/cardTypes'
import { CARD_COLLECTION, titleField, type AnyType, type Card } from '../../src/model/cards'
import { cardsFrom, fromDocs, ownTypesFrom, withTypesOf, WS_COLLECTIONS, type Docs, type RawDoc } from '../../src/model/fromDocs'
import { ownTypeDef } from '../../src/model/ownTypes'
import { factsOf } from '../../src/model/cardFacts'
import { retype } from '../../src/model/retype'
import { LONG_TEXT_MAX } from '../../src/model/limits'
import { ALICE, fixtureDocs, ID, T, WORKSPACE, wsFrom } from './fixtures/ws'

const empty = (): Docs => Object.fromEntries(WS_COLLECTIONS.map((c) => [c, []])) as unknown as Docs
const moved = () => wsFrom(fixtureDocs(), { ...WORKSPACE, cardsIn: 'cards' })
const ctxOf = (ws = moved()): OpCtx => ({ ws, actor: ALICE, now: T + 1000, newId: counterIds('n') })
const PARTNER = ownTypeDef({ id: 'ct-partner', name: 'Partner', tone: 'gold' })
const refusedBy = (f: () => unknown) => {
  try {
    f()
  } catch (e) {
    return e instanceof OpsRefused ? e : null
  }
  return null
}

afterEach(() => {
  forgetOwnTypes()
  overlayOwnTypes(null)
})

describe('a card whose type is gone', () => {
  it('F1: loads, as an `unknown type` card, and nothing that reads it throws', () => {
    const docs = empty()
    docs.pieces = [{ id: 'p1', kind: 'plane', x: 0, y: 0, w: 400, h: 300, name: 'P', createdAt: 1 }] as never
    docs.cards = [{ id: 'c1', type: 'ct-ghost', pieceId: 'p1', title: 'Orphan', x: 0, y: 0, values: { amount: '3' }, createdAt: 1 }] as never
    const ws = fromDocs(docs)
    const c = ws.cards.find((x) => x.id === 'c1')!
    expect(c).toMatchObject({ type: 'ct-ghost', title: 'Orphan' })
    expect(typeDef(c.type)).toMatchObject({ id: 'ct-ghost', name: UNKNOWN_WORD, fields: [], fixed: false })
    expect(findType(c.type)).toBeUndefined()
    expect(typeWord(c.type)).toBe(UNKNOWN_WORD)
    expect(titleField(c.type)).toBe('title')
    expect(CARD_COLLECTION[c.type]).toBe('cards')
    expect(factsOf(ws.cards, ws).get('c1')).toBeDefined()
  })

  it("F2's load side: a type doc that can't be read is left out, its cards `unknown type`, the load goes on", () => {
    const docs = empty()
    docs.pieces = [{ id: 'p1', kind: 'plane', x: 0, y: 0, w: 400, h: 300, name: 'P', createdAt: 1 }] as never
    docs.cardTypes = [{ id: 'ct-bad', name: 'Bad', tone: 'gold', createdAt: 1, fields: [{ key: 'k', label: 'K', kind: 'choice', options: 'a,b' }] }] as never
    docs.cards = [{ id: 'c1', type: 'ct-bad', pieceId: 'p1', title: 'x', x: 0, y: 0, createdAt: 1 }] as never
    const ws = fromDocs(docs)
    expect(ws.cards.map((c) => c.id)).toEqual(['c1'])
  })

  it('can be given another type: what it held goes into its notes', () => {
    const ws = moved()
    const ghost = { id: 'gh', type: 'ct-gone' as AnyType, pieceId: ID.planeA, title: 'Ghost', x: 0, y: 0, notes: 'Was here.', values: { amount: '€3' } } as Card
    const r = retype({ ...ws, cards: [...ws.cards, ghost] }, 'gh', 'idea')
    expect(r.ok && r.from.name).toBe(UNKNOWN_WORD)
    expect(r.ok && r.notes).toBe('Was here.\n\namount: €3')
  })
})

describe("a workspace's own types are its own", () => {
  it('F3: the list shown is replaced whole, never added to; a workspace closed is forgotten', () => {
    showOwnTypes([PARTNER])
    expect(findType('ct-partner')).toBe(PARTNER)
    showOwnTypes([])
    expect(findType('ct-partner')).toBeUndefined()
    expect(ownTypes()).toEqual([])
    showOwnTypes([PARTNER], 'a')
    forgetOwnTypes('a')
    expect(findType('ct-partner')).toBeUndefined()
  })

  it('F3: reading a workspace (fromDocs, project) never writes the list shown', () => {
    const a = empty()
    a.cardTypes = [{ id: 'ct-only-in-a', name: 'OnlyA', tone: 'gold', createdAt: 1 }] as never
    fromDocs(a)
    expect(ownTypes().map((t) => t.id)).not.toContain('ct-only-in-a')
    expect(findType('ct-only-in-a')).toBeUndefined()
  })

  it('G1 / F11: a type only shown (another workspace, a deleted one) is never written onto a card here', () => {
    // Workspace A's type still on the screen's list; workspace B has none of its own.
    showOwnTypes([PARTNER])
    const ctx = ctxOf()
    expect(ctx.ws.cardTypes ?? []).toEqual([])
    expect(retype(ctx.ws, ID.anna, 'ct-partner').ok).toBe(false)
    expect(refusedBy(() => buildBatch(ctx, [{ op: 'change_card_type', args: { card: ID.anna, to: 'ct-partner' } }]))).not.toBeNull()
    expect(refusedBy(() => buildBatch(ctx, [{ op: 'create_card', args: { type: 'ct-partner', plane: ID.planeA, title: 'x' } }]))).not.toBeNull()
    // A write made by hand is refused by the check too.
    const plan: Plan = { op: 'by hand', label: '', ids: {}, writes: [{ coll: 'cards', id: 'zz1', set: { type: 'ct-partner', pieceId: ID.planeA, title: 'x', x: 0, y: 0 } }] }
    const v = validate([plan], ctx.ws, ALICE)
    expect(v.ok).toBe(false)
  })

  it('G2: a type made in a batch counts for the batch, and is never left on the list shown when the batch is dropped', () => {
    const ctx = ctxOf()
    const plans = buildBatch(ctx, [
      { op: 'create_card_type', args: { name: 'Partner', meaning: 'Who we work with.', fields: [{ label: 'Since', kind: 'text' }] } },
      { op: 'create_card', args: { type: 'ct-partner', plane: ID.planeA, title: 'Awin', values: { Since: '2020' } } },
    ])
    expect(validate(plans, ctx.ws, ALICE)).toEqual({ ok: true })
    const ws = project(ctx.ws, plans)
    expect(ws.cards.find((c) => c.title === 'Awin')?.values).toEqual({ since: '2020' })
    // Dropped (never applied): nothing about it stays.
    expect(findType('ct-partner')).toBeUndefined()
    expect(addableTypes().map((t) => t.id)).not.toContain('ct-partner')
    // Renamed in a preview, the list shown keeps the real name.
    showOwnTypes(ownTypesFrom((ws.cardTypes ?? []) as unknown as RawDoc[]))
    buildBatch({ ...ctx, ws }, [{ op: 'update_card_type', args: { type: 'ct-partner', name: 'Ally' } }])
    expect(typeWord('ct-partner')).toBe('Partner')
  })

  it("a preview's types are drawn over the list shown while it is open, and gone with it", () => {
    showOwnTypes([])
    overlayOwnTypes([PARTNER])
    expect(typeWord('ct-partner')).toBe('Partner')
    // What may be made is only what is stored.
    expect(addableTypes().map((t) => t.id)).not.toContain('ct-partner')
    overlayOwnTypes(null)
    expect(findType('ct-partner')).toBeUndefined()
  })

  it('a scope asks exactly its own list, nested, and gives the list shown back after', () => {
    showOwnTypes([PARTNER])
    const deal = ownTypeDef({ id: 'ct-deal', name: 'Deal', tone: 'lime' })
    withOwnTypes([deal], () => {
      expect(findType('ct-partner')).toBeUndefined()
      expect(withOwnTypes([], () => findType('ct-deal'))).toBeUndefined()
      expect(findType('ct-deal')).toBe(deal)
    })
    expect(() => withOwnTypes([deal], () => { throw new Error('x') })).toThrow('x')
    expect(findType('ct-partner')).toBe(PARTNER)
    expect(withTypesOf({ cardTypes: [{ id: 'ct-deal', name: 'Deal', tone: 'lime' }] }, () => typeWord('ct-deal'))).toBe('Deal')
  })
})

describe('reading the cards', () => {
  it('M2: a card in its old collection and in `cards` (a move stopped half way) is read once, the copy in `cards`', () => {
    const cards = cardsFrom({ customer: [{ id: 'c1', pieceId: 'p', title: 'Old', x: 0, y: 0 }] } as never, [{ id: 'c1', type: 'customer', pieceId: 'p', title: 'New', x: 0, y: 0 }])
    expect(cards.map((c) => [c.id, c.title])).toEqual([['c1', 'New']])
  })

  it("U4 (model): a package says how many of a workspace's own type it holds", () => {
    showOwnTypes([PARTNER])
    const cards = [
      { id: 'pk', type: 'package', pieceId: 'p', title: 'Pk', x: 0, y: 0, memberIds: ['o1'] },
      { id: 'o1', type: 'ct-partner', pieceId: 'p', title: 'Awin', x: 0, y: 0 },
    ] as Card[]
    expect(factsOf(cards, { evidence: [], competitorFeatures: [], edges: [] }).get('pk')?.meta).toBe('1 Partner')
  })
})

describe('a card given another type', () => {
  it(`K5: refused with why when its notes would pass ${LONG_TEXT_MAX} characters`, () => {
    const ws = {
      cardTypes: [{ id: 'ct-thing', name: 'Thing', tone: 'gold' }],
      cards: [{ id: 'c1', type: 'idea', title: 'I', notes: 'x'.repeat(LONG_TEXT_MAX - 10), validation: 'testing' }],
      edges: [],
      evidence: [{ nodeId: 'c1', text: 'y'.repeat(500), stance: 'supports' }],
      competitorFeatures: [],
      comparisons: [],
    }
    const r = retype(ws, 'c1', 'ct-thing')
    expect(r.ok).toBe(false)
    expect(!r.ok && r.why).toMatch(/20000/)
  })
})
