// Ticking and unticking what a workspace is for (D-530, docs/specs/bundles.md §3): one plan, one undo step.
import { describe, expect, it } from 'vitest'
import { PACK_TYPES } from '../../src/model/packs/more'
import type { CardTypeDoc } from '../../src/model/ownTypes'
import { setUses } from '../../src/ops/bundles'

const sales = PACK_TYPES.sales.map((t) => ({ ...t, createdAt: 1 })) as CardTypeDoc[]
const ctx = (cardTypes: CardTypeDoc[] = [], cards: { id: string; type: string }[] = []) =>
  ({ ws: { wid: 'w1', cardTypes, cards }, now: 100, actor: { uid: 'alice', name: 'Alice' }, newId: () => 'x' }) as never

describe('setUses', () => {
  it('ticked: the workspace says so and the bundle comes in, with what it came from', () => {
    const { plan, stays } = setUses(ctx(), { from: ['idea'], to: ['idea', 'sell'] })
    expect(plan.writes[0]).toEqual({ coll: 'workspace', id: 'w1', patch: { uses: ['idea', 'sell'] } })
    expect(plan.writes.slice(1, 4).map((w) => [w.id, (w.set as { bundle?: string }).bundle])).toEqual([['ct-account', 'sales'], ['ct-deal', 'sales'], ['ct-objection', 'sales']])
    // And what came in is recorded (D-538 phase 2 step 2).
    expect(plan.writes[4]).toEqual({ coll: 'bundles', id: 'sales', set: { version: '1.0', owner: 'northstar', ids: { account: 'ct-account', deal: 'ct-deal', objection: 'ct-objection' }, at: 100, by: 'alice' } })
    expect(stays).toEqual([])
  })
  it('ticked again with its types here: the use case and the record are written, no type twice', () => {
    const { plan } = setUses(ctx(sales), { from: [], to: ['sell'] })
    expect(plan.writes.map((w) => `${w.coll}/${w.id}`)).toEqual(['workspace/w1', 'bundles/sales'])
  })
  it('unticked: types with no cards go, with the links to them; those with cards stay and are said', () => {
    const made: CardTypeDoc = { id: 'ct-partner', name: 'Partner', tone: 'gold', links: [{ to: 'ct-deal', kind: 'relates' }], createdAt: 1 }
    const { plan, stays } = setUses(ctx([...sales, made], [{ id: 'c1', type: 'ct-account' }, { id: 'c2', type: 'ct-account' }]), { from: ['sell'], to: [] })
    expect(plan.writes.filter((w) => w.del).map((w) => w.id)).toEqual(['ct-deal', 'ct-objection'])
    expect(plan.writes.find((w) => w.id === 'ct-partner')?.patch).toMatchObject({ links: { $delete: true } })
    expect(stays).toEqual([{ name: 'Account', cards: 2 }])
  })
  it('a type made here is never taken', () => {
    const made: CardTypeDoc = { id: 'ct-partner', name: 'Partner', tone: 'gold', createdAt: 1 }
    const { plan } = setUses(ctx([made]), { from: ['sell'], to: [] })
    expect(plan.writes.some((w) => w.id === 'ct-partner')).toBe(false)
  })
})
