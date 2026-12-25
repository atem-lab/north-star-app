// Compared with (D-538, founder-bundle.md §8 step 1.4): a made type's list compared with another type, each row ≈ one
// card of it (kept on the row, `ours`), as a competitor's features ≈ ours; the card matched lists the rows; a match goes
// when its card, or what the list is compared with, does.
import { describe, expect, it } from 'vitest'
import { counterIds } from '../../src/ops/newId'
import { validate } from '../../src/ops/validate'
import { project } from '../../src/ops/project'
import { buildBatch } from '../../src/ops/registry'
import { DELETE, OpsRefused, type OpCtx } from '../../src/ops/types'
import { ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { cleanCardType, cleanListRow, rowOurs } from '../../src/model/clean'
import { showOwnTypes } from '../../src/model/cardTypes'
import { typeText } from '../../src/agent/read/ownTypes'
import { ALICE, ID, fixtureWs, T } from './fixtures/ws'

type Ws = OpCtx['ws']
type Op = { op: string; args: Record<string, unknown> }
const at = (ws: Ws): OpCtx => ({ ws, actor: ALICE, now: T + 1000, newId: counterIds('new') })
const run = (ws: Ws, ops: Op[]) => {
  const plans = buildBatch(at(ws), ops)
  expect(validate(plans, ws, ALICE)).toEqual({ ok: true })
  return { plans, ws: project(ws, plans) }
}
const refusal = (ws: Ws, ops: Op[]) => {
  try {
    buildBatch(at(ws), ops)
  } catch (e) {
    expect(e).toBeInstanceOf(OpsRefused)
    return (e as OpsRefused).errors[0].message
  }
  throw new Error('not refused')
}

// A supplier lists its products, each compared with one of our features; and a feature to match.
function withSupplier() {
  const made = run(fixtureWs(), [
    { op: 'create_card_type', args: { name: 'Supplier', meaning: 'Who sells to us.', list: { one: 'Product', compares: 'feature' } } },
    { op: 'create_card', args: { type: 'ct-supplier', plane: ID.planeA, title: 'Lenz', handle: '$s' } },
    { op: 'create_card', args: { type: 'feature', plane: ID.planeA, title: 'Oat rolls', handle: '$f' } },
  ])
  const [s, f] = [made.plans[1].ids.$s as string, made.plans[2].ids.$f as string]
  showOwnTypes((made.ws.cardTypes as CardTypeDoc[]).map(ownTypeDef))
  const row = run(made.ws, [{ op: 'create_list_row', args: { card: s, name: 'Rolls', ours: f, handle: '$r' } }])
  return { ws: row.ws, supplier: s, feature: f, row: row.plans[0].ids.$r as string }
}

describe('a made type’s list compared with another type', () => {
  it('stored on its list; a row keeps the card it matches; the agent reads both', () => {
    const { ws, row, feature } = withSupplier()
    const doc = ws.cardTypes!.find((t) => t.id === 'ct-supplier') as CardTypeDoc
    expect(doc.list?.compares).toBe('feature')
    expect(ownTypeDef(doc).lists[0].compares).toBe('feature')
    expect(ws.listRows!.find((r) => r.id === row)!.ours).toBe(feature)
    expect(typeText(ownTypeDef(doc))).toMatch(/each compared with a feature card/)
  })

  it('by name too; never its own type; an unknown one refused', () => {
    const ws = fixtureWs()
    const named = run(ws, [{ op: 'create_card_type', args: { name: 'Supplier', meaning: 'x', list: { one: 'Product', compares: 'Features' } } }])
    expect((named.ws.cardTypes![0] as CardTypeDoc).list?.compares).toBe('feature')
    expect(refusal(named.ws, [{ op: 'update_card_type', args: { type: 'ct-supplier', list: { compares: 'ct-supplier' } } }])).toMatch(/its own type/)
    expect(refusal(named.ws, [{ op: 'update_card_type', args: { type: 'ct-supplier', list: { compares: 'nothing-here' } } }])).toMatch(/no card type/)
  })

  it('a row matched only to a card of that type, and only when its list compares', () => {
    const { ws, row, supplier } = withSupplier()
    const idea = ws.cards.find((c) => c.type === 'idea')!
    expect(refusal(ws, [{ op: 'update_list_row', args: { row, ours: idea.id } }])).toMatch(/is idea, not feature/)
    const off = run(ws, [{ op: 'update_card_type', args: { type: 'ct-supplier', list: { compares: null } } }]).ws
    showOwnTypes((off.cardTypes as CardTypeDoc[]).map(ownTypeDef))
    expect(refusal(off, [{ op: 'create_list_row', args: { card: supplier, name: 'Buns', ours: idea.id } }])).toMatch(/aren't compared with a type/)
  })

  it('unmatched in one step; compared with nothing or another type, every match goes', () => {
    const { ws, row } = withSupplier()
    const un = run(ws, [{ op: 'update_list_row', args: { row, ours: null } }])
    expect(un.plans[0].label).toMatch(/^match Product Rolls/)
    expect(un.ws.listRows!.find((r) => r.id === row)!.ours).toBeUndefined()
    const other = run(ws, [{ op: 'update_card_type', args: { type: 'ct-supplier', list: { compares: 'idea' } } }])
    expect(other.plans[0].writes.find((w) => w.id === row)?.patch).toMatchObject({ ours: DELETE })
    expect(other.ws.listRows!.find((r) => r.id === row)!.ours).toBeUndefined()
  })

  it('the card matched deleted: the row stays, unmatched', () => {
    const { ws, row, feature } = withSupplier()
    const after = run(ws, [{ op: 'delete', args: { ids: [feature] } }]).ws
    const r = after.listRows!.find((x) => x.id === row)!
    expect(r).toBeTruthy()
    expect(r.ours).toBeUndefined()
  })

  it('the cleaners keep it as the app reads it', () => {
    expect(cleanCardType({ id: 'ct-s', tone: 'gold', name: 'S', list: { one: 'Product', compares: 'feature' } }, T)!.list).toMatchObject({ compares: 'feature' })
    expect(cleanCardType({ id: 'ct-s', tone: 'gold', name: 'S', list: { one: 'Product', compares: 'Bad Id!' } }, T)!.list).not.toHaveProperty('compares')
    expect(rowOurs({ ours: 'f1' })).toBe('f1')
    expect(rowOurs({ ours: 5 })).toBeUndefined()
    expect(cleanListRow({ values: { name: 'Rolls' }, ours: 'f1' }, T, { fields: [] })).not.toHaveProperty('ours')
  })
})
