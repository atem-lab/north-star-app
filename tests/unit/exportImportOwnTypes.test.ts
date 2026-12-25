// A workspace's own card types through an export and back in (the user's card types test list, item 33): the file
// keeps a made type, its cards with their values, its list's rows and a holder's members; the import brings them all
// with new ids, every reference following (a card's type keeps its `ct-…` id, a row its card, a holder its members, a
// link its two ends). importOwnTypes.test.ts tries the cleaning alone, importReads.test.ts members and rows from a
// file written by hand; this one goes from makeBundle's file, on Firebase in memory.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as mem from '../../src/memory/firestore'
import { memory } from '../../src/memory/memory'
import { BUNDLE_COLLECTIONS, makeBundle } from '../../src/io/bundle'

type Set = { path: string; data: Record<string, unknown> }
const sets: Set[] = []

vi.mock('../../src/data/backend/firestore', () => import('../../src/memory/firestore'))
vi.mock('../../src/data/store', () => ({ db: () => mem.getFirestore() }))
vi.mock('../../src/data/workspaces', () => ({ createWorkspace: async () => 'w2', deleteWorkspace: vi.fn(async () => {}) }))
vi.mock('../../src/data/documents', () => ({ filesAvailable: () => false }))
vi.mock('../../src/data/writes', () => ({
  sendFile: async () => {},
  newBatch: () => {
    const b = mem.writeBatch()
    const set = b.set
    b.set = (ref: { path: string }, data: Record<string, unknown>, o?: { merge?: boolean }) => (sets.push({ path: ref.path, data }), set(ref as never, data, o))
    return b
  },
}))

const { importWorkspace } = await import('../../src/data/importWorkspace')

const T = 1_700_000_000_000
const at = { pieceId: 'p1', x: 0, y: 0, createdAt: T, updatedAt: T }

// A workspace as the export reads it: a type with fields and a list, one that holds cards, their cards and a link.
function exported() {
  const data = Object.fromEntries(BUNDLE_COLLECTIONS.map((c) => [c, []])) as unknown as Parameters<typeof makeBundle>[1]
  data.pieces = [{ id: 'p1', kind: 'plane', x: 0, y: 0, w: 2000, h: 2000, name: '01 Deals', createdAt: T, updatedAt: T }]
  data.cardTypes = [
    { id: 'ct-deal', name: 'Deal', tone: 'gold', createdBy: 'uid-1', createdAt: T, fields: [{ key: 'stage', label: 'Stage', kind: 'choice', options: ['new', 'signed'] }, { key: 'price', label: 'Price', kind: 'number' }, { key: 'city', label: 'City', kind: 'text' }], list: { one: 'need', fields: [{ key: 'hours', label: 'Hours', kind: 'number' }], compares: 'ct-deal' } },
    { id: 'ct-crew', name: 'Crew', tone: 'lime', holds: true, createdAt: T },
  ]
  data.cards = [
    { id: 'd-acme', type: 'ct-deal', title: 'Acme', values: { stage: 'signed', price: 1200, city: 'Wolfsburg' }, ...at },
    { id: 'd-globex', type: 'ct-deal', title: 'Globex', values: { stage: 'new' }, ...at },
    { id: 'w-crew', type: 'ct-crew', title: 'Kitchen', memberIds: ['d-acme', 'd-globex'], ...at },
  ]
  // D-538: the row matched to Globex, its list compared with deals.
  data.items = [{ id: 'n-1', cardId: 'd-acme', list: 'rows', values: { name: 'Invoices', hours: 3 }, ours: 'd-globex', createdAt: T, updatedAt: T }]
  data.edges = [{ id: 'e-1', fromId: 'd-acme', fromType: 'ct-deal', toId: 'd-globex', toType: 'ct-deal', kind: 'relates', createdAt: T, updatedAt: T }]
  return makeBundle({ name: 'Deals' }, data, [])
}

beforeEach(() => {
  memory.docs.clear()
  sets.length = 0
})

const idOf = (s: Set) => s.path.split('/').at(-1)!

describe("a made type's cards exported and imported", () => {
  it('the file keeps the types, the cards with their values in `cards`, the rows and the members', () => {
    const b = exported()
    expect(b.cardTypes.map((t) => t.id)).toEqual(['ct-deal', 'ct-crew'])
    expect(b.cards.find((c) => c.id === 'd-acme')).toMatchObject({ type: 'ct-deal', values: { stage: 'signed', price: 1200, city: 'Wolfsburg' } })
    expect(b.cards.find((c) => c.id === 'w-crew')).toMatchObject({ memberIds: ['d-acme', 'd-globex'] })
    expect(b.items).toEqual([expect.objectContaining({ id: 'n-1', cardId: 'd-acme', list: 'rows' })])
  })

  it('come back with new ids, their type, values, rows, members and links following', async () => {
    await importWorkspace(exported(), 'u2', 'Bo')
    const types = sets.filter((s) => /\/cardTypes\/[^/]+$/.test(s.path))
    expect(types.map(idOf)).toEqual(['ct-deal', 'ct-crew'])
    expect(types[0].data).toMatchObject({ name: 'Deal', fields: [{ key: 'stage' }, { key: 'price' }, { key: 'city' }], list: { one: 'need', compares: 'ct-deal' } })
    const card = (title: string) => sets.find((s) => /\/cards\/[^/]+$/.test(s.path) && s.data.title === title)!
    const [acme, globex, crew] = ['Acme', 'Globex', 'Kitchen'].map(card)
    for (const c of [acme, globex, crew]) expect(['d-acme', 'd-globex', 'w-crew']).not.toContain(idOf(c))
    expect(acme.data).toMatchObject({ type: 'ct-deal', values: { stage: 'signed', price: 1200, city: 'Wolfsburg' } })
    expect(globex.data).toMatchObject({ type: 'ct-deal', values: { stage: 'new' } })
    expect(crew.data.memberIds).toEqual([idOf(acme), idOf(globex)])
    const plane = sets.find((s) => /\/pieces\/[^/]+$/.test(s.path))!
    for (const c of [acme, globex, crew]) expect(c.data.pieceId).toBe(idOf(plane))
    const rows = sets.filter((s) => /\/items\/[^/]+$/.test(s.path) && s.data.list === 'rows')
    expect(rows).toHaveLength(1)
    expect(idOf(rows[0])).not.toBe('n-1')
    expect(rows[0].data).toMatchObject({ cardId: idOf(acme), values: { name: 'Invoices', hours: 3 }, ours: idOf(globex) })
    const edges = sets.filter((s) => /\/edges\/[^/]+$/.test(s.path))
    expect(edges.map((s) => s.data)).toEqual([expect.objectContaining({ fromId: idOf(acme), toId: idOf(globex), kind: 'relates' })])
  })
})
