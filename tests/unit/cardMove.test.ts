// Phase 2's move (card-types.md §5.2, step 2.1), now only how an older file's six are read (D-538 phase 4 step 4.5):
// each of the six's cards in its old collection's shape turned into the `cards` shape, which its cleaner keeps whole.
import { describe, expect, it } from 'vitest'
import { fromItemDoc, toCardsDoc, toItemDoc, toItemFields } from '../../src/model/cardMove'
import { typeDef, typesInOrder } from '../../src/model/cardTypes'
import { fixtureDocs, lensDocs } from './fixtures/ws'
import { SIX_COLLECTIONS, kept } from './fixtures/sixDocs'
import { cleanCard, cleanOwnCard } from '../../src/model/clean'
import { fromDocs } from '../../src/model/fromDocs'
import { BUNDLE_COLLECTIONS, makeBundle, type BundleCollection, type Raw } from '../../src/io/bundle'

// Every fixture card in the old shape, and a full one of each type with every field any type takes.
const FULL = { x: 10, y: 20, pieceId: 'p1', title: 'T', name: 'N', body: 'B', notes: 'Nn', tags: ['a'], folded: true, url: 'https://x.io', description: 'D', pricing: '9', audience: 'cooks', regions: ['US', 'Germany'], validation: 'testing', priority: 'P1', status: 'building', impact: 'high', effort: 'S', criteria: [{ id: 'c1', text: 'fast' }], memberIds: ['m'], createdAt: 5, updatedAt: 6 }

function cards() {
  const out: { type: string; doc: Record<string, unknown> }[] = []
  for (const docs of [fixtureDocs(), lensDocs()])
    for (const [coll, type] of Object.entries(SIX_COLLECTIONS)) for (const { id: _, ...doc } of (docs as unknown as Record<string, Record<string, unknown>[]>)[coll] ?? []) out.push({ type, doc })
  for (const t of typesInOrder()) out.push({ type: t.id, doc: FULL })
  return out
}

describe('an older file\'s six, read into cards', () => {
  const all = cards()
  it('reaches every type', () => expect(new Set(all.map((c) => c.type)).size).toBe(typesInOrder().length))

  for (const { type, doc } of all)
    it(`${type}: read into cards, its cleaner keeps it whole`, () => {
      const { pieceId: _p, memberIds: _m, ...rest } = toCardsDoc(type as never, doc)
      expect(cleanCard(type as never, toCardsDoc(type as never, doc), 1)).toEqual({ createdAt: 1, updatedAt: 1, ...rest })
    })

  it("a cards doc holds what every card has, its type, `values` and its lists, nothing of its old collection's names", () => {
    for (const { type, doc } of all) {
      const t = typeDef(type)
      const allowed = new Set(['type', 'pieceId', 'title', 'body', 'x', 'y', 'tags', 'folded', 'memberIds', 'values', 'createdAt', 'updatedAt', ...t.lists.map((l) => l.key)])
      expect(Object.keys(toCardsDoc(type as never, doc)).filter((k) => !allowed.has(k))).toEqual([])
    }
  })

  it('one of the six in cards is cleaned by its type (step 2.2)', () => {
    for (const t of typesInOrder()) {
      const stored = { id: 'x', ...toCardsDoc(t.id, FULL), junk: 1 }
      expect(cleanOwnCard(stored, 1)).toEqual(cleanCard(t.id, stored, 1))
      expect(cleanOwnCard(stored, 1)).not.toHaveProperty('junk')
    }
    // A value not its own, or out of its options, is dropped.
    expect(cleanOwnCard({ id: 'x', type: 'feature', title: 't', x: 0, y: 0, values: { priority: 'P9', impact: 'high', junk: 'j' } }, 1)).toEqual({ type: 'feature', title: 't', x: 0, y: 0, values: { impact: 'high' }, createdAt: 1, updatedAt: 1 })
  })

  it("a competitor's name is the title, its notes the body, its profile in values", () => {
    const c = toCardsDoc('competitor', { pieceId: 'p', x: 1, y: 2, name: 'Stubenkoch', notes: 'good', regions: ['US'], url: 'https://s.de', createdAt: 1, updatedAt: 1 })
    expect(c).toEqual({ type: 'competitor', pieceId: 'p', x: 1, y: 2, title: 'Stubenkoch', body: 'good', values: { regions: ['US'], url: 'https://s.de' }, createdAt: 1, updatedAt: 1 })
  })

  it('an export keeps every card in cards and the feature rows in their own collection (steps 2.5, 4.5)', () => {
    const docs = kept(fixtureDocs()) as unknown as Record<string, Raw[]>
    const data = (d: Record<string, Raw[]>) => Object.fromEntries(BUNDLE_COLLECTIONS.map((c) => [c, d[c] ?? []])) as Record<BundleCollection, Raw[]>
    const moved: Record<string, Raw[]> = { ...docs, items: docs.competitorFeatures.map(({ id, ...d }) => ({ id, ...toItemDoc(d) }) as Raw), competitorFeatures: [] }
    const sorted = (b: Record<string, unknown>) => Object.fromEntries(BUNDLE_COLLECTIONS.map((c) => [c, [...(b[c] as Raw[])].sort((x, y) => (x.id < y.id ? -1 : 1))]))
    const w = { name: 'W' }
    const bundle = makeBundle(w, data(moved), [])
    expect(sorted(bundle)).toEqual(sorted(makeBundle(w, data(docs), [])))
    expect(bundle.cards.length).toBe(docs.cards.length)
  })

  it("a competitor's feature row as an item and back is the same doc (step 2.5)", () => {
    const full = { competitorId: 'c1', name: 'N', description: 'D', category: 'ordering', availability: 'paid', url: 'https://x.io', createdAt: 1, updatedAt: 2 }
    expect(toItemDoc(full)).toEqual({ cardId: 'c1', list: 'features', values: { name: 'N', description: 'D', category: 'ordering', availability: 'paid', url: 'https://x.io' }, createdAt: 1, updatedAt: 2 })
    expect(fromItemDoc(toItemDoc(full))).toEqual(full)
    for (const docs of [fixtureDocs(), lensDocs()]) for (const { id: _, ...d } of docs.competitorFeatures as Record<string, unknown>[]) expect(fromItemDoc(toItemDoc(d))).toEqual(d)
    expect(toItemFields({ name: 'M', competitorId: 'c2', updatedAt: 3 })).toEqual({ 'values.name': 'M', cardId: 'c2', updatedAt: 3 })
    expect(toItemFields({ name: 'M', category: 'x' }, true)).toEqual({ values: { name: 'M', category: 'x' } })
  })

  it('a workspace with its feature rows as items reads the same (step 2.5)', () => {
    for (const docs of [fixtureDocs(), lensDocs()]) {
      const rows = docs.competitorFeatures as Record<string, unknown>[]
      const moved = { ...docs, competitorFeatures: [], items: rows.map(({ id, ...d }) => ({ id: id as string, ...toItemDoc(d) })) } as typeof docs
      const byId = (l: { id: string }[]) => [...l].sort((a, b) => (a.id < b.id ? -1 : 1))
      expect(byId(fromDocs(kept(moved)).competitorFeatures)).toEqual(byId(fromDocs(kept(docs)).competitorFeatures))
    }
  })
})
