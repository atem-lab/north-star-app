// Phase 2's move (card-types.md §5.2, step 2.1): every one of the six's cards turned into the `cards` shape and back
// is the same doc, and the `cards` doc holds only what that shape takes.
import { describe, expect, it } from 'vitest'
import { fromCardsDoc, toCardsDoc } from '../../src/model/cardMove'
import { typeDef, typesInOrder } from '../../src/model/cardTypes'
import { fixtureDocs, lensDocs } from './fixtures/ws'
import { cleanCard, cleanOwnCard } from '../../src/model/clean'
import { fromDocs } from '../../src/model/fromDocs'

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
      expect(back.doc).toEqual(doc)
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
})
