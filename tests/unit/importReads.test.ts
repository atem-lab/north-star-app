// The import against firestore.rules' read budget and the items rule (the card types' fix plan, P2b): each batch holds
// cards of at most OWN_TYPES_PER_BATCH own types (a card of an own type costs its batch one read of its type, and a
// batch's rules read at most 20 documents), and a competitor's feature with no name is left out (validItem refuses a
// blank one). Run on Firebase in memory, every batch the import commits recorded.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as mem from '../../src/memory/firestore'
import { memory } from '../../src/memory/memory'
import { OWN_TYPES_PER_BATCH } from '../../src/model/limits'
import { BUNDLE_COLLECTIONS, BUNDLE_FORMAT, BUNDLE_VERSION, type Bundle } from '../../src/io/bundle'

type Set = { path: string; data: Record<string, unknown> }
const batches: Set[][] = []

vi.mock('../../src/data/backend/firestore', () => import('../../src/memory/firestore'))
vi.mock('../../src/data/store', () => ({ db: () => mem.getFirestore() }))
vi.mock('../../src/data/workspaces', () => ({ createWorkspace: async () => 'w1', deleteWorkspace: vi.fn(async () => {}) }))
vi.mock('../../src/data/documents', () => ({ filesAvailable: () => false }))
vi.mock('../../src/data/writes', () => ({
  sendFile: async () => {},
  newBatch: () => {
    const b = mem.writeBatch()
    const seen: Set[] = []
    batches.push(seen)
    const set = b.set
    b.set = (ref: { path: string }, data: Record<string, unknown>, o?: { merge?: boolean }) => (seen.push({ path: ref.path, data }), set(ref as never, data, o))
    return b
  },
}))

const { importWorkspace } = await import('../../src/data/importWorkspace')

const T = 1_700_000_000_000
function bundleWith(types: number, cardsPerType = 2): Bundle {
  const data = Object.fromEntries(BUNDLE_COLLECTIONS.map((c) => [c, []])) as unknown as Record<string, unknown[]>
  data.pieces = [{ id: 'p1', kind: 'plane', x: 0, y: 0, w: 2000, h: 2000, name: 'P', createdAt: T, updatedAt: T }]
  data.cardTypes = Array.from({ length: types }, (_, i) => ({ id: `ct-t${i}`, name: `T${i}`, tone: 'gold', createdAt: T }))
  data.cards = Array.from({ length: types * cardsPerType }, (_, i) => ({ id: `c${i}`, type: `ct-t${i % types}`, title: `C${i}`, pieceId: 'p1', x: 0, y: 0, createdAt: T, updatedAt: T }))
  data.competitors = [{ id: 'comp', title: 'Rival', pieceId: 'p1', x: 0, y: 0, createdAt: T, updatedAt: T }]
  data.competitorFeatures = [
    { id: 'f1', competitorId: 'comp', name: 'Fast', createdAt: T, updatedAt: T },
    { id: 'f2', competitorId: 'comp', name: '   ', createdAt: T, updatedAt: T },
    { id: 'f3', competitorId: 'comp', createdAt: T, updatedAt: T },
  ]
  return { format: BUNDLE_FORMAT, version: BUNDLE_VERSION, exportedAt: new Date(T).toISOString(), workspace: { name: 'W' }, documents: [], ...data } as unknown as Bundle
}

const ownTypesIn = (b: Set[]) => new Set(b.filter((s) => /\/cards\/[^/]+$/.test(s.path) && /^ct-/.test(String(s.data.type))).map((s) => s.data.type))

beforeEach(() => {
  memory.docs.clear()
  batches.length = 0
})

describe('importing cards of many own types', () => {
  it(`cuts its batches so none holds cards of more than ${OWN_TYPES_PER_BATCH} own types, and brings every card`, async () => {
    const types = 30
    const r = await importWorkspace(bundleWith(types), 'u1', 'Ann')
    expect(batches.length).toBeGreaterThan(1)
    for (const b of batches) expect(ownTypesIn(b).size).toBeLessThanOrEqual(OWN_TYPES_PER_BATCH)
    const cards = batches.flat().filter((s) => /\/cards\/[^/]+$/.test(s.path) && /^ct-/.test(String(s.data.type)))
    expect(cards).toHaveLength(types * 2)
    // The types themselves come before any card of theirs.
    const order = batches.flat().map((s) => s.path)
    const firstCard = order.findIndex((p) => /\/cards\//.test(p))
    expect(order.filter((p) => /\/cardTypes\//.test(p)).every((p) => order.indexOf(p) < firstCard)).toBe(true)
    expect(r.workspaceId).toBe('w1')
  })

  it('keeps one batch when the types fit', async () => {
    await importWorkspace(bundleWith(3), 'u1', 'Ann')
    expect(batches).toHaveLength(1)
  })
})

describe("a competitor's feature with no name", () => {
  it('is left out and counted as skipped', async () => {
    const r = await importWorkspace(bundleWith(1), 'u1', 'Ann')
    const items = batches.flat().filter((s) => /\/items\//.test(s.path))
    expect(items.map((s) => (s.data.values as { name: string }).name)).toEqual(['Fast'])
    expect(r.skipped).toBeGreaterThanOrEqual(2)
  })
})
