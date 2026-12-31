// The import against firestore.rules' read budget and the items rule (the card types' fix plan, P2b): each batch holds
// cards of at most OWN_TYPES_PER_BATCH own types (a card of an own type costs its batch one read of its type, and a
// batch's rules read at most 20 documents), and a competitor's feature with no name is left out (validItem refuses a
// blank one). Run on Firebase in memory, every batch the import commits recorded.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as mem from '../../src/memory/firestore'
import { memory } from '../../src/memory/memory'
import { OWN_LIST_ROWS_MAX, OWN_TYPES_PER_BATCH } from '../../src/model/limits'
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
  // Every card in `cards` as a file keeps it (D-538 phase 4 step 4.5), a competitor among them.
  data.cards = [
    { id: 'comp', type: 'competitor', title: 'Rival', pieceId: 'p1', x: 0, y: 0, createdAt: T, updatedAt: T },
    ...Array.from({ length: types * cardsPerType }, (_, i) => ({ id: `c${i}`, type: `ct-t${i % types}`, title: `C${i}`, pieceId: 'p1', x: 0, y: 0, createdAt: T, updatedAt: T })),
  ]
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

// Card types phase 4.3: what a made type's card holds and the rows of its list come over with their new ids.
describe("importing a made type's members and list rows", () => {
  it('maps members to the new cards, brings rows to their card cleaned against its list, leaves out the rest', async () => {
    const b = bundleWith(0)
    b.cardTypes = [
      { id: 'ct-release', name: 'Release', tone: 'lime', holds: true, createdAt: T },
      { id: 'ct-supplier', name: 'Supplier', tone: 'sand', list: { one: 'product', fields: [{ key: 'price', label: 'Price', kind: 'number' }] }, createdAt: T },
    ]
    b.cards = [
      ...b.cards,
      { id: 'r1', type: 'ct-release', title: 'Pilot', pieceId: 'p1', x: 0, y: 0, memberIds: ['comp', 'gone'], createdAt: T, updatedAt: T },
      { id: 's1', type: 'ct-supplier', title: 'Lenz', pieceId: 'p1', x: 0, y: 0, createdAt: T, updatedAt: T },
    ]
    b.items = [
      { id: 'row1', cardId: 's1', list: 'rows', values: { name: 'Croissant', price: '2.5', other: 'x' }, createdAt: T },
      { id: 'row2', cardId: 's1', list: 'rows', values: { name: '  ' }, createdAt: T },
      { id: 'row3', cardId: 'r1', list: 'rows', values: { name: 'No list here' }, createdAt: T },
      { id: 'row4', cardId: 'gone', list: 'rows', values: { name: 'No card' }, createdAt: T },
    ]
    await importWorkspace(b, 'u1', 'Ann')
    const sets = batches.flat()
    const card = (title: string) => sets.find((s) => /\/cards\/[^/]+$/.test(s.path) && s.data.title === title)!
    const comp = sets.find((s) => /\/cards\/[^/]+$/.test(s.path) && s.data.type === 'competitor')!
    expect(card('Pilot').data.memberIds).toEqual([comp.path.split('/').pop()])
    const rows = sets.filter((s) => /\/items\/[^/]+$/.test(s.path) && s.data.list === 'rows')
    expect(rows.map((s) => s.data)).toEqual([{ cardId: card('Lenz').path.split('/').pop(), list: 'rows', values: { price: 2.5, name: 'Croissant' }, createdAt: T, updatedAt: expect.any(Number) }])
  })

  it('leaves out the rows, members and links of a card whose plane is missing, and rows past the limit (P4-06)', async () => {
    const b = bundleWith(0)
    b.cardTypes = [
      { id: 'ct-release', name: 'Release', tone: 'lime', holds: true, createdAt: T },
      { id: 'ct-supplier', name: 'Supplier', tone: 'sand', list: { one: 'product' }, createdAt: T },
    ]
    const at = { pieceId: 'p1', x: 0, y: 0, createdAt: T, updatedAt: T }
    b.cards = [
      ...b.cards,
      { id: 'r1', type: 'ct-release', title: 'Pilot', ...at, memberIds: ['lost', 's1'] },
      { id: 'lost', type: 'ct-supplier', title: 'Lost', ...at, pieceId: 'nowhere' },
      { id: 's1', type: 'ct-supplier', title: 'Lenz', ...at },
    ]
    b.edges = [{ id: 'e1', fromId: 's1', fromType: 'ct-supplier', toId: 'lost', toType: 'ct-supplier', kind: 'relates' }]
    const row = (id: string, cardId: string) => ({ id, cardId, list: 'rows', values: { name: id }, createdAt: T })
    b.items = [row('x', 'lost'), ...Array.from({ length: OWN_LIST_ROWS_MAX + 5 }, (_, i) => row(`n${i}`, 's1'))]
    const r = await importWorkspace(b, 'u1', 'Ann')
    const sets = batches.flat()
    const lenz = sets.find((s) => s.data.title === 'Lenz')!.path.split('/').pop()
    const rows = sets.filter((s) => s.data.list === 'rows')
    expect(new Set(rows.map((s) => s.data.cardId))).toEqual(new Set([lenz]))
    expect(rows).toHaveLength(OWN_LIST_ROWS_MAX)
    expect(sets.find((s) => s.data.title === 'Pilot')!.data.memberIds).toEqual([lenz])
    expect(sets.filter((s) => /\/edges\//.test(s.path))).toHaveLength(0)
    // The card, its row, the five past the limit, the link, and bundleWith's two nameless features.
    expect(r.skipped).toBe(10)
  })
})

// A matrix unfolding a made type's cards into their list (D-499 phase 8) files its cells under `card~row`: the row gets a
// new id on import, and its score follows it.
it('a score on a list row follows the row to its new id', async () => {
  const b = bundleWith(1, 1) as unknown as Record<string, unknown[]>
  b.cardTypes = [{ id: 'ct-t0', name: 'T0', tone: 'gold', list: { one: 'need' }, createdAt: T }]
  b.items = [{ id: 'r-old', cardId: 'c0', list: 'rows', values: { name: 'Invoices' }, createdAt: T }]
  b.pieces = [...b.pieces, { id: 'm1', kind: 'matrix', x: 0, y: 0, w: 500, h: 500, name: 'M', createdAt: T, updatedAt: T, matrix: { rows: { type: 'ct-t0', items: [], unfold: 'list' }, cols: { items: [{ id: 'x', name: 'x' }] }, cell: 'number', steps: [] } }]
  b.cells = [{ id: 'm1_c0~r-old_x', matrixId: 'm1', row: 'c0~r-old', col: 'x', value: 4, updatedAt: T }]
  await importWorkspace(b as unknown as Bundle, 'u1', 'Ann')
  const all = batches.flat()
  const row = all.find((s) => /\/items\//.test(s.path) && s.data.list === 'rows')!
  const card = all.find((s) => /\/cards\//.test(s.path) && s.data.type === 'ct-t0')!
  const id = (s: Set) => s.path.split('/').at(-1)!
  const cell = all.find((s) => /\/cells\//.test(s.path))!
  expect(id(row)).not.toBe('r-old')
  expect(cell.data.row).toBe(`${id(card)}~${id(row)}`)
})
