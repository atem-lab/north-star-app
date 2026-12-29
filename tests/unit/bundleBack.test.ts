// A bundle's type put back as its file has it (D-538 phase 2 step 5, `back to Sell's`): stepsBack's steps, run by
// update_card_type as any change is, leave the type as its file writes it; what goes is said first.
import { describe, expect, it } from 'vitest'
import { fixtureDocs, wsFrom, ALICE, T } from './fixtures/ws'
import { updateCardType } from '../../src/ops/cardTypes'
import { stepsBack } from '../../src/bundles/back'
import { changedHere, fileDocOf } from '../../src/bundles/shown'
import { typeDocsOf } from '../../src/bundles/format'
import { NORTH_STAR_BUNDLES } from '../../src/bundles'
import type { CardTypeDoc } from '../../src/model/ownTypes'
import type { OpCtx } from '../../src/ops/types'

const SALES = typeDocsOf(NORTH_STAR_BUNDLES.find((b) => b.id === 'sales')!).map((t) => ({ ...t, createdAt: 1 })) as CardTypeDoc[]
const ctx = (types: CardTypeDoc[]): OpCtx => {
  const d = fixtureDocs()
  d.cardTypes = types as never
  return { ws: wsFrom(d), actor: ALICE, now: T, newId: () => 'n' }
}
// The type after a plan: its patch over it, a `$delete` taking the key away.
function after(doc: CardTypeDoc, writes: readonly { id: string; patch?: Record<string, unknown> }[]): CardTypeDoc {
  const p = writes.find((w) => w.id === doc.id)?.patch ?? {}
  const d = { ...doc } as Record<string, unknown>
  for (const [k, v] of Object.entries(p)) if (v && typeof v === 'object' && '$delete' in v) delete d[k]
    else d[k] = v
  return d as CardTypeDoc
}
// Changed here by steps, then put back.
function roundTrip(id: string, change: Parameters<typeof updateCardType>[1]) {
  const doc = SALES.find((t) => t.id === id)!
  const changed = after(doc, updateCardType(ctx(SALES), { ...change, type: id }).writes)
  expect(changedHere(changed)).toBe(true)
  const back = stepsBack(changed, fileDocOf(changed)!)
  const types = SALES.map((t) => (t.id === id ? changed : t))
  const put = after(changed, updateCardType(ctx(types), { type: id, ...back.steps }).writes)
  return { put, back }
}

describe('back to its bundle', () => {
  it('names, colour, meaning and an ability put back', () => {
    const { put } = roundTrip('ct-deal', { name: 'Opportunity', tone: 'gold', meaning: 'Ours.', holds: true, wide: true })
    expect(changedHere(put)).toBe(false)
  })
  it('a field renamed, moved, turned, one added and one deleted, put back by key and in order', () => {
    const { put, back } = roundTrip('ct-deal', { rename: [{ key: 'worth', label: 'Value' }], place: [{ key: 'worth', show: 'panel' }], add: [{ label: 'Source', kind: 'text' }], drop: ['next'] })
    expect(changedHere(put)).toBe(false)
    expect(put.fields!.map((f) => f.key)).toEqual(['stage', 'worth', 'next'])
    // What goes is said: the field added here.
    expect(back.drops).toEqual(['Source'])
  })
  it("a choice's values and its stage put back", () => {
    const { put } = roundTrip('ct-deal', { choices: [{ key: 'stage', add: ['paused'], drop: ['offer'] }], stage: null })
    expect(changedHere(put)).toBe(false)
  })
  it("a list's fields and the links and counts put back", () => {
    const { put } = roundTrip('ct-account', { listFields: { drop: ['reach'], add: [{ label: 'Email', kind: 'text' }] }, links: { drop: ['customer'] }, counts: null })
    expect(changedHere(put)).toBe(false)
  })
  it('a status switched on here goes, said first', () => {
    const { put, back } = roundTrip('ct-objection', { tested: true })
    expect(changedHere(put)).toBe(false)
    expect(back.off).toEqual(['their status and evidence'])
  })
  it('a field turned is turned back', () => {
    const { put } = roundTrip('ct-deal', { turn: [{ key: 'next', kind: 'long' }] })
    expect(changedHere(put)).toBe(false)
    const { put: again, back } = roundTrip('ct-account', { turn: [{ key: 'size', kind: 'money' }] })
    expect(changedHere(again)).toBe(false)
    expect(back.steps.drop).toBeUndefined()
  })
  it('nothing changed: no steps', () => {
    const doc = SALES[0]
    expect(stepsBack(doc, fileDocOf(doc)!).steps).toEqual({})
  })
})
