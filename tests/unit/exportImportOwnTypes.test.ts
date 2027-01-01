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
    // A file with no use cases tested an idea: Test an idea's six come in as the workspace's type docs (D-538 step 5).
    expect(types.map(idOf)).toEqual(['ct-deal', 'ct-crew', 'customer', 'problem', 'competitor', 'idea', 'feature', 'package'])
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

  // D-538 phase 4 step 5: a file from before the move comes in as the move left live: the six and Test an idea's
  // record written, a status kept on top read into `values`, a comparison's match on its row.
  it('an older file comes in as the move left a workspace', async () => {
    const data = Object.fromEntries(BUNDLE_COLLECTIONS.map((c) => [c, []])) as unknown as Parameters<typeof makeBundle>[1]
    data.pieces = [{ id: 'p1', kind: 'plane', x: 0, y: 0, w: 2000, h: 2000, name: '01 Test', createdAt: T, updatedAt: T }]
    data.cards = [
      { id: 'i1', type: 'idea', title: 'Pre-order', validation: 'testing', ...at },
      { id: 'f1', type: 'feature', title: 'QR', ...at },
      { id: 'f2', type: 'feature', title: 'Stamps', ...at },
      { id: 'k1', type: 'competitor', title: 'Orderly', ...at },
    ]
    data.competitorFeatures = [{ id: 'r1', competitorId: 'k1', name: 'Table QR', createdAt: T }]
    // Two of ours naming one row: the app showed the last in id order, as the move kept it.
    data.comparisons = [
      { id: 'f1_k1', featureId: 'f1', competitorId: 'k1', competitorFeatureId: 'r1', updatedAt: T },
      { id: 'f2_k1', featureId: 'f2', competitorId: 'k1', competitorFeatureId: 'r1', criteria: {}, updatedAt: T },
    ]
    await importWorkspace(makeBundle({ name: 'Old' }, data, []), 'u2', 'Bo')
    expect(sets.filter((s) => /\/cardTypes\/[^/]+$/.test(s.path)).map(idOf)).toEqual(['customer', 'problem', 'competitor', 'idea', 'feature', 'package'])
    expect(sets.find((s) => s.path.endsWith('/bundles/founder'))?.data).toMatchObject({ ids: { idea: 'idea', feature: 'feature' }, by: 'u2' })
    const card = (title: string) => sets.find((s) => /\/cards\/[^/]+$/.test(s.path) && s.data.title === title)!
    expect(card('Pre-order').data).toMatchObject({ values: { validation: 'testing' } })
    expect(card('Pre-order').data.validation).toBeUndefined()
    const row = sets.find((s) => s.data.name === 'Table QR' || (s.data.values as { name?: string } | undefined)?.name === 'Table QR')!
    expect(row.data.ours).toBe(idOf(card('Stamps')))
    for (const c of sets.filter((s) => /\/comparisons\/[^/]+$/.test(s.path))) expect(c.data.competitorFeatureId).toBeUndefined()
  })

  it('a file for something else writes none of the six', async () => {
    const data = Object.fromEntries(BUNDLE_COLLECTIONS.map((c) => [c, []])) as unknown as Parameters<typeof makeBundle>[1]
    await importWorkspace(makeBundle({ name: 'Sales', uses: ['sell'] }, data, []), 'u2', 'Bo')
    expect(sets.filter((s) => /\/(cardTypes|bundles)\//.test(s.path))).toEqual([])
  })
})
