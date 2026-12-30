// What Bundles' place shows (D-538 phase 2 step 3): installed, made here, could add; a bundle's type changed here.
import { describe, expect, it } from 'vitest'
import { bundlesShown, changedHere } from '../../src/bundles/shown'
import { PACK_TYPES } from '../../src/model/packs/more'
import { founderPack } from '../../src/model/packs/founder'
import type { CardTypeDoc } from '../../src/model/ownTypes'

const sales = PACK_TYPES.sales.map((t) => ({ ...t, createdAt: 1 })) as CardTypeDoc[]
const mine: CardTypeDoc = { id: 'ct-partner', name: 'Partner', tone: 'gold', createdAt: 1 }

describe('bundlesShown', () => {
  it('installed with their types here, made here, and the rest to add', () => {
    const s = bundlesShown({ installed: new Set(['founder', 'sales']), own: [...sales, mine], six: founderPack() })
    expect(s.here.map((b) => [b.id, b.types.length])).toEqual([['founder', 6], ['sales', 3]])
    expect(s.made.types.map((t) => t.name)).toEqual(['Partner'])
    expect(s.could.map((b) => [b.id, b.types.map((t) => t.name)])).toEqual([['product', ['Request', 'Bug', 'Release', 'Metric']], ['research', ['Question', 'Interview', 'Finding', 'Source']]])
    expect(s.here[1]).toMatchObject({ name: 'Sell', by: 'North Star', version: '1.0', needs: ['Test an idea'] })
  })
  it("a type of a bundle taken out stays, as this workspace's", () => {
    const s = bundlesShown({ installed: new Set(['founder']), own: [sales[0]], six: founderPack() })
    expect(s.made.types.map((t) => t.name)).toEqual(['Account'])
  })
})

describe('changedHere', () => {
  it('as it came is not changed; renamed or given a field is', () => {
    expect(changedHere(sales[1])).toBe(false)
    expect(changedHere({ ...sales[1], name: 'Contract' })).toBe(true)
    expect(changedHere({ ...sales[1], fields: [...(sales[1].fields ?? []), { key: 'owner', label: 'Owner', kind: 'text' }] })).toBe(true)
  })
  it('reads its links by the ids its keys got here', () => {
    const deal = { ...sales[1], id: 'ct-deal-2', links: [{ to: 'ct-acc', kind: 'part-of', must: true }] }
    const record = { id: 'sales', version: '1.0', owner: 'northstar', ids: { account: 'ct-acc', deal: 'ct-deal-2', objection: 'ct-objection' }, at: 1, by: 'a' }
    expect(changedHere(deal, record)).toBe(false)
    // Without the record its links name another type than the file's.
    expect(changedHere({ ...deal, id: 'ct-deal' })).toBe(true)
  })
  it('one made here is never changed', () => expect(changedHere(mine)).toBe(false))
})
