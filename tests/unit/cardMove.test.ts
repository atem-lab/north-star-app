// Phase 2's move (card-types.md §5.2, step 2.1): every one of the six's cards turned into the `cards` shape and back
// is the same doc, and the `cards` doc holds only what that shape takes.
import { describe, expect, it } from 'vitest'
import { fromCardsDoc, fromItemDoc, toCardsDoc, toCardsFields, toItemDoc, toItemFields } from '../../src/model/cardMove'
import { hasField, typeDef, typesInOrder } from '../../src/model/cardTypes'
import { fixtureDocs, lensDocs } from './fixtures/ws'
import { cleanCard, cleanOwnCard } from '../../src/model/clean'
import { fromDocs } from '../../src/model/fromDocs'
import { BUNDLE_COLLECTIONS, makeBundle, type BundleCollection, type Raw } from '../../src/io/bundle'

// Every fixture card, and a full one of each type made by the cleaner from every field it takes.
const FULL = { x: 10, y: 20, pieceId: 'p1', title: 'T', name: 'N', body: 'B', notes: 'Nn', tags: ['a'], folded: true, url: 'https://x.io', description: 'D', pricing: '9', audience: 'cooks', regions: ['US', 'Germany'], validation: 'testing', priority: 'P1', status: 'building', impact: 'high', effort: 'S', criteria: [{ id: 'c1', text: 'fast' }], memberIds: ['m'], createdAt: 5, updatedAt: 6 }

function cards() {
  const out: { type: string; doc: Record<string, unknown> }[] = []
  for (const docs of [fixtureDocs(), lensDocs()])
    for (const t of typesInOrder()) for (const d of (docs as Record<string, Record<string, unknown>[]>)[t.collection] ?? []) {
        const { id: _, ...doc } = d
        out.push({ type: t.id, doc })
      }
  for (const t of typesInOrder()) {
    const full = cleanCard(t.id, FULL, 1)!
    out.push({ type: t.id, doc: { ...full, pieceId: 'p1', ...(t.abilities.holds && { memberIds: ['m'] }) } })
  }
  return out
}

describe('the move to one cards collection', () => {
  const all = cards()
  it('reaches every type', () => expect(new Set(all.map((c) => c.type)).size).toBe(typesInOrder().length))

  for (const { type, doc } of all)
    it(`${type}: there and back is the same doc`, () => {
      const back = fromCardsDoc(toCardsDoc(type as never, doc))
      expect(back.type).toBe(type)
      // A status is kept only by a type that has one (D-538 phase 4 step 4.2: it is a field, in `values`).
      const { validation, ...rest } = doc as Record<string, unknown>
      expect(back.doc).toEqual(hasField(type, 'validation') ? doc : rest)
      void validation
    })

  it("a cards doc holds what every card has, its type, `values` and its lists, nothing of its own collection's names", () => {
    for (const { type, doc } of all) {
      const t = typeDef(type)
      const allowed = new Set(['type', 'pieceId', 'title', 'body', 'x', 'y', 'tags', 'folded', 'validation', 'memberIds', 'values', 'createdAt', 'updatedAt', ...t.lists.map((l) => l.key)])
      expect(Object.keys(toCardsDoc(type as never, doc)).filter((k) => !allowed.has(k))).toEqual([])
    }
  })

  it('one of the six in cards is cleaned as in its own collection (step 2.2)', () => {
    for (const t of typesInOrder()) {
      const raw = { ...FULL, junk: 1, values: undefined }
      const moved = { id: 'x', ...toCardsDoc(t.id, cleanCard(t.id, { id: 'x', ...raw }, 1)!), junk: 1 }
      expect(cleanOwnCard(moved, 1)).toEqual(toCardsDoc(t.id, cleanCard(t.id, { id: 'x', ...raw }, 1)!))
    }
    // A value not its own, or out of its options, is dropped as the old cleaner drops it.
    expect(cleanOwnCard({ id: 'x', type: 'feature', title: 't', x: 0, y: 0, values: { priority: 'P9', impact: 'high', junk: 'j' } }, 1)).toEqual({ type: 'feature', title: 't', x: 0, y: 0, values: { impact: 'high' }, createdAt: 1, updatedAt: 1 })
  })

  it("a competitor's name is the title, its notes the body, its profile in values", () => {
    const c = toCardsDoc('competitor', { pieceId: 'p', x: 1, y: 2, name: 'Stubenkoch', notes: 'good', regions: ['US'], url: 'https://s.de', createdAt: 1, updatedAt: 1 })
    expect(c).toEqual({ type: 'competitor', pieceId: 'p', x: 1, y: 2, title: 'Stubenkoch', body: 'good', values: { regions: ['US'], url: 'https://s.de' }, createdAt: 1, updatedAt: 1 })
  })

  it('a workspace with the six moved into cards reads the same (step 2.3)', () => {
    for (const docs of [fixtureDocs(), lensDocs()]) {
      const moved = { ...docs, cards: [...(docs.cards ?? [])] } as typeof docs
      for (const t of typesInOrder()) {
        const coll = t.collection as keyof typeof docs
        for (const { id, ...d } of docs[coll] as Record<string, unknown>[]) moved.cards.push({ id: id as string, ...toCardsDoc(t.id, d) })
        moved[coll] = []
      }
      expect(fromDocs(moved).cards).toEqual(fromDocs(docs).cards)
    }
  })

  it("a change's fields renamed for cards (step 2.4)", () => {
    expect(toCardsFields('competitor', { name: 'Wolt', notes: 'n', regions: ['US'], x: 3, tags: ['a'] })).toEqual({ title: 'Wolt', body: 'n', 'values.regions': ['US'], x: 3, tags: ['a'] })
    expect(toCardsFields('feature', { priority: 'P1', validation: 'testing', criteria: [] }, true)).toEqual({ values: { priority: 'P1' }, validation: 'testing', criteria: [] })
    expect(toCardsFields('customer', { title: 't', body: 'b' })).toEqual({ title: 't', body: 'b' })
  })

  it('a moved workspace exports the same file, the six and the feature rows in their own collections (steps 2.4, 2.5)', () => {
    const docs = fixtureDocs() as unknown as Record<string, Raw[]>
    const data = (d: Record<string, Raw[]>) => Object.fromEntries(BUNDLE_COLLECTIONS.map((c) => [c, d[c] ?? []])) as Record<BundleCollection, Raw[]>
    const moved: Record<string, Raw[]> = { ...docs, cards: [...(docs.cards ?? [])] }
    for (const t of typesInOrder()) {
      for (const { id, ...d } of docs[t.collection]) moved.cards.push({ id, ...toCardsDoc(t.id, d) } as Raw)
      moved[t.collection] = []
    }
    moved.items = docs.competitorFeatures.map(({ id, ...d }) => ({ id, ...toItemDoc(d) }) as Raw)
    moved.competitorFeatures = []
    const sorted = (b: Record<string, unknown>) => Object.fromEntries(BUNDLE_COLLECTIONS.map((c) => [c, [...(b[c] as Raw[])].sort((x, y) => (x.id < y.id ? -1 : 1))]))
    const w = { name: 'W' }
    expect(sorted(makeBundle(w, data(moved), []))).toEqual(sorted(makeBundle(w, data(docs), [])))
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
      expect(byId(fromDocs(moved).competitorFeatures)).toEqual(byId(fromDocs(docs).competitorFeatures))
    }
  })
})
