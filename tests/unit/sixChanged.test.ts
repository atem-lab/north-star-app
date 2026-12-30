// D-538 phase 4 step 4.3b: Test an idea's six change their words and look in Bundles as any type does; their fields
// and what they can do wait for step 4.5. One a workspace hasn't written yet is written whole from its file.
import { describe, expect, it } from 'vitest'
import { fixtureDocs, wsFrom, ALICE, T } from './fixtures/ws'
import { updateCardType } from '../../src/ops/cardTypes'
import { OpsRefused, type OpCtx } from '../../src/ops/types'
import { sixDocs } from '../../src/model/packs/founder'
import type { CardTypeDoc } from '../../src/model/ownTypes'

const ctx = (types: CardTypeDoc[] = []): OpCtx => {
  const d = fixtureDocs()
  d.cardTypes = types as never
  return { ws: wsFrom(d), actor: ALICE, now: T, newId: () => 'n' }
}
const customer = () => ({ ...sixDocs()[0], bundle: 'founder', createdAt: 1 }) as CardTypeDoc

describe("Test an idea's six changed", () => {
  it('a workspace not moved yet writes the one changed whole, from its file', () => {
    const p = updateCardType(ctx(), { type: 'customer', name: 'client', meaning: 'Who pays us.' })
    expect(p.writes).toHaveLength(1)
    expect(p.writes[0]).toMatchObject({ coll: 'cardTypes', id: 'customer', set: { name: 'client', meaning: 'Who pays us.', plural: 'customers', role: 'who', tested: true, bundle: 'founder', createdBy: ALICE.uid } })
    expect((p.writes[0].set as Record<string, unknown>).id).toBeUndefined()
  })
  it('one written already is patched', () => {
    const p = updateCardType(ctx([customer()]), { type: 'customer', icon: 'star', tone: 'gold' })
    expect(p.writes).toEqual([{ coll: 'cardTypes', id: 'customer', patch: { icon: 'star', tone: 'gold', updatedAt: T } }])
  })
  it('keeps its own name, and never takes another of the six', () => {
    expect(updateCardType(ctx([customer()]), { type: 'customer', name: 'customer' }).writes).toEqual([])
    expect(() => updateCardType(ctx(), { type: 'customer', name: 'problem' })).toThrow(/already a card type/)
  })
  it('its fields and what it can do wait', () => {
    expect(() => updateCardType(ctx(), { type: 'customer', tested: false })).toThrow(OpsRefused)
    expect(() => updateCardType(ctx(), { type: 'competitor', add: [{ label: 'Size', kind: 'text' }] } as never)).toThrow(/only its words and look/)
  })
})
