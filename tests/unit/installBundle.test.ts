// A bundle installed and taken out (D-538 phase 2 step 2, founder-bundle.md §4–§5): one step each, recorded in
// `bundles/{id}`, its use case ticked with it while use cases show the six.
import { describe, expect, it } from 'vitest'
import { PACK_TYPES } from '../../src/model/packs/more'
import type { CardTypeDoc } from '../../src/model/ownTypes'
import type { InstalledBundle } from '../../src/model/installed'
import { installBundle, removeBundle } from '../../src/ops/bundles'
import { OpsRefused } from '../../src/ops/types'

const research = PACK_TYPES.research.map((t) => ({ ...t, createdAt: 1 })) as CardTypeDoc[]
const record = (id: string): InstalledBundle => ({ id, version: '1.0', owner: 'northstar', ids: {}, at: 1, by: 'alice' })
const ctx = (o: { uses?: string[]; cardTypes?: CardTypeDoc[]; bundles?: InstalledBundle[]; cards?: { id: string; type: string }[] } = {}) =>
  ({ ws: { wid: 'w1', workspace: { uses: o.uses ?? ['idea'] }, cardTypes: o.cardTypes ?? [], bundles: o.bundles ?? [], cards: o.cards ?? [] }, now: 100, actor: { uid: 'alice', name: 'Alice' }, newId: () => 'x' }) as never

describe('install_bundle', () => {
  it('brings its types, records the ids its keys got, ticks its use case', () => {
    const p = installBundle(ctx(), { bundle: 'research' })
    expect(p.writes.filter((w) => w.coll === 'cardTypes').map((w) => w.id)).toEqual(['ct-question', 'ct-interview', 'ct-finding', 'ct-source'])
    expect(p.writes.find((w) => w.coll === 'bundles')).toEqual({ coll: 'bundles', id: 'research', set: { version: '1.0', owner: 'northstar', ids: { question: 'ct-question', interview: 'ct-interview', finding: 'ct-finding', source: 'ct-source' }, at: 100, by: 'alice' } })
    expect(p.writes.find((w) => w.coll === 'workspace')).toEqual({ coll: 'workspace', id: 'w1', patch: { uses: ['idea', 'learn'] } })
    // New docs, so the undo step reads nothing for them.
    expect(p.made).toEqual(['ct-question', 'ct-interview', 'ct-finding', 'ct-source', 'research'])
  })
  it('a type here by its name is that type, under its id here', () => {
    const mine: CardTypeDoc = { id: 'ct-q', name: 'Question', tone: 'gold', createdAt: 1 }
    const p = installBundle(ctx({ cardTypes: [mine] }), { bundle: 'research' })
    expect(p.writes.some((w) => w.coll === 'cardTypes' && w.id === 'ct-question')).toBe(false)
    expect((p.writes.find((w) => w.coll === 'bundles')!.set as { ids: Record<string, string> }).ids.question).toBe('ct-q')
  })
  it("Test an idea writes the app's own six as its file has them (D-538 phase 4 step 4.3), and records them", () => {
    const six = ['customer', 'problem', 'competitor', 'idea', 'feature', 'package']
    const p = installBundle(ctx({ uses: [] }), { bundle: 'founder' })
    expect(p.writes.map((w) => `${w.coll}/${w.id}`)).toEqual([...six.map((k) => `cardTypes/${k}`), 'bundles/founder', 'workspace/w1'])
    expect(p.writes[0].set).toMatchObject({ name: 'customer', bundle: 'founder', role: 'who', tested: true, createdBy: expect.any(String) })
    // One the workspace has already is kept as it is.
    const again = installBundle(ctx({ uses: [], cardTypes: [{ id: 'customer', name: 'client', tone: 'customer', bundle: 'founder' }] }), { bundle: 'founder' })
    expect(again.writes.filter((w) => w.coll === 'cardTypes').map((w) => w.id)).toEqual(six.slice(1))
    expect((p.writes.find((w) => w.coll === 'bundles')!.set as { ids: Record<string, string> }).ids).toEqual({ customer: 'customer', problem: 'problem', competitor: 'competitor', idea: 'idea', feature: 'feature', package: 'package' })
  })
  it('refuses one already here, recorded or ticked before the record, and one unknown', () => {
    expect(() => installBundle(ctx({ bundles: [record('research')] }), { bundle: 'research' })).toThrow(/already here/)
    expect(() => installBundle(ctx({ uses: ['learn'] }), { bundle: 'research' })).toThrow(/already here/)
    expect(() => installBundle(ctx(), { bundle: 'events' })).toThrow(OpsRefused)
  })
})

describe('remove_bundle', () => {
  it('takes its record and its types with no cards; those with cards stay and are said; its use case unticked', () => {
    const { plan, stays } = removeBundle(ctx({ uses: ['idea', 'learn'], cardTypes: research, bundles: [record('research')], cards: [{ id: 'c1', type: 'ct-finding' }] }), { bundle: 'research' })
    expect(plan.writes.filter((w) => w.del).map((w) => `${w.coll}/${w.id}`)).toEqual(['bundles/research', 'cardTypes/ct-question', 'cardTypes/ct-interview', 'cardTypes/ct-source'])
    expect(plan.writes.find((w) => w.coll === 'workspace')?.patch).toEqual({ uses: ['idea'] })
    expect(stays).toEqual([{ name: 'Finding', cards: 1 }])
  })
  it('one ticked before records were kept is taken out too', () => {
    const { plan } = removeBundle(ctx({ uses: ['learn'], cardTypes: research }), { bundle: 'research' })
    expect(plan.writes.some((w) => w.coll === 'bundles')).toBe(false)
    expect(plan.writes.filter((w) => w.coll === 'cardTypes' && w.del)).toHaveLength(4)
  })
  it('refuses one not here', () => {
    expect(() => removeBundle(ctx(), { bundle: 'sales' })).toThrow(/isn't here/)
  })
})

describe('a bundle installed, brought in by a file', () => {
  it('keeps its record, naming only the types that came over, installed by whoever brings it', async () => {
    const { cleanInstalled } = await import('../../src/model/clean')
    const raw = { id: 'research', version: '1.0', owner: 'northstar', ids: { question: 'ct-question', finding: 'ct-gone' }, at: 5, by: 'bob' }
    expect(cleanInstalled(raw, 9, 'alice', (t) => t === 'ct-question')).toEqual({ version: '1.0', owner: 'northstar', ids: { question: 'ct-question' }, at: 5, by: 'alice' })
    expect(cleanInstalled({ ...raw, id: 'Research!' }, 9, 'alice', () => true)).toBeNull()
    expect(cleanInstalled({ ...raw, owner: 'acme' }, 9, 'alice', () => true)).toBeNull()
  })
})
