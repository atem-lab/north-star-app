// A bundle's setups (D-538 phase 2 step 6, founder-bundle.md §5): the matrix, table and deck templates that name the
// six are Test an idea's, offered only while it is installed; the blank ones, every card, tasks and priorities stay the
// app's. The agent's `template` names the same list, and one of a bundle not here is refused, saying which to add.
import { describe, expect, it } from 'vitest'
import { NORTH_STAR_BUNDLES } from '../../src/bundles'
import { checkBundle } from '../../src/bundles/check'
import { bundleTemplates, madeSetup, SETUP_BUNDLES, templatesFor, type BundleSetup } from '../../src/bundles/setups'
import { bundlesShown } from '../../src/bundles/shown'
import type { BundleData } from '../../src/bundles/format'
import { counterIds } from '../../src/ops/newId'
import { buildBatch } from '../../src/ops/registry'
import { OpsRefused, type OpCtx } from '../../src/ops/types'
import { ALICE, fixtureDocs, T, wsFrom, WORKSPACE } from './fixtures/ws'
import { keysOfBundle } from '../../src/model/packs/founder'

const keys = (kind: 'matrix' | 'table' | 'deck', installed: string[]) => templatesFor(kind, new Set(installed)).map((t) => t.key)
const ctxOf = (uses?: string[]): OpCtx => ({ ws: wsFrom(fixtureDocs(), { ...WORKSPACE, ...(uses ? { uses } : {}) }), actor: ALICE, now: T + 1000, newId: counterIds('new') })
const refused = (f: () => unknown) => {
  try {
    f()
  } catch (e) {
    if (e instanceof OpsRefused) return e.errors.map((p) => `${p.message} | ${p.fix}`)
    throw e
  }
  return []
}

describe("a bundle's setups", () => {
  it('Test an idea installed, the menus list what they always did; without it, only the app’s own', () => {
    expect([keys('matrix', ['founder']), keys('table', ['founder']), keys('deck', ['founder'])]).toEqual([
      ['compare', 'pain', 'score', 'blank'],
      ['cards', 'features', 'competitors', 'blank'],
      ['tasks', 'features', 'priorities'],
    ])
    expect([keys('matrix', ['sales']), keys('table', []), keys('deck', [])]).toEqual([['blank'], ['cards', 'blank'], ['tasks', 'priorities']])
  })

  it('every file with setups is read where the ops are, and only those', () => {
    expect(SETUP_BUNDLES.map((b) => b.id)).toEqual(NORTH_STAR_BUNDLES.filter((b) => b.setups?.length).map((b) => b.id))
  })

  it('names a type by the id it got here, its own like it beside', () => {
    const b: BundleData = {
      id: 'events',
      version: '1.0',
      owner: 'northstar',
      name: 'Events',
      line: 'Venues and who comes.',
      types: [{ key: 'venue', name: 'Venue', tone: 'sand' } as BundleData['types'][number]],
      setups: [
        { key: 'venues', kind: 'table', name: 'venues', hint: 'each venue and its price', table: { types: ['venue'], cols: [{ field: 'venue:price' }, { name: 'fit', kind: 'scale', scale: 'five' }] } },
        { key: 'who', kind: 'matrix', name: 'venues × customers', hint: 'which venue suits whom', matrix: { rows: { type: 'venue' }, cols: { type: 'customer' }, cell: 'text', scale: 'level' } },
      ],
    }
    const ids = counterIds('c')
    const [table] = bundleTemplates('table', b, { id: 'events', version: '1.0', owner: 'northstar', ids: { venue: 'ct-venue-2' }, at: T, by: 'u-alice' })
    expect(table.setup(ids)).toEqual({
      rows: { rules: [{ field: 'type', values: ['ct-venue-2'] }], items: [] },
      cols: [{ id: 'c001', field: 'ct-venue-2:price' }, { id: 'c002', name: 'fit', kind: 'scale', steps: expect.any(Array) }],
    })
    // No record: a key's own id, and one of the app's six itself.
    expect(madeSetup(b.setups![1] as BundleSetup, (k) => (k === 'venue' ? 'ct-venue' : k), ids)).toMatchObject({ rows: { type: 'ct-venue' }, cols: { type: 'customer' }, cell: 'text' })
  })

  it("is shown on its bundle's page", () => {
    const shown = bundlesShown({ installed: new Set(['founder']), own: [], six: [] })
    const founder = [...shown.here, ...shown.could].find((b) => b.id === 'founder')!
    expect(founder.setups.map((s) => `${s.kind}: ${s.name}`)).toEqual([
      'matrix: features × competitors',
      'matrix: problems × customers',
      'matrix: ideas × criteria',
      'table: features',
      'table: competitors',
      'deck: features by status',
    ])
  })

  it("the agent's template: one of a bundle not here is refused, saying which bundle brings it", () => {
    const make = (ctx: OpCtx, matrix: Record<string, unknown>) => buildBatch(ctx, [{ op: 'create_piece', args: { kind: 'matrix', canvas: 'main', name: 'M', matrix } }])
    expect(refused(() => make(ctxOf(), { template: 'compare' }))).toEqual([])
    expect(refused(() => make(ctxOf(['sales']), { template: 'compare' }))).toEqual([
      "the matrix template compare comes with Test an idea, which isn't in this workspace | add Test an idea in Bundles first, or use one of blank",
    ])
    expect(refused(() => make(ctxOf([]), { template: 'nope' }))).toEqual(['there is no matrix template nope | use one of blank'])
    expect(refused(() => make(ctxOf([]), { template: 'blank' }))).toEqual([])
  })

  it('a setup that names a type the bundle can’t reach, or is not one, is said, never mended', () => {
    const keysOf = new Map(NORTH_STAR_BUNDLES.map((b) => [b.id, keysOfBundle(b)]))
    const base = { id: 'events', version: '0.1', owner: 'northstar', name: 'Events', line: 'Venues and who comes.', types: [{ key: 'venue', name: 'Venue', tone: 'sand' }] }
    expect(checkBundle({ ...base, setups: [{ key: 'v', kind: 'deck', name: 'venues', hint: 'by stage', deck: { types: ['venue'], colField: 'status' } }] }, keysOf).problems).toEqual([])
    expect(
      checkBundle({ ...base, setups: [{ key: 'v', kind: 'deck', name: 'venues', hint: 'by stage', deck: { types: ['account'], colField: 'status' } }, { key: 'w', kind: 'chart', name: 'x', hint: 'y' }] }, keysOf).problems,
    ).toEqual([
      'setup 1 names account, which is not a type of this bundle or of one it needs',
      'setup 2\'s kind is one of matrix, table, deck',
      'setup 2 has its chart',
    ])
  })
})
