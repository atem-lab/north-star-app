// Judged on (D-538, founder-bundle.md §8 step 1.3): any made type may list what its cards are judged on, as a feature's
// must-haves (D-133): kept on the card, unfolded by a matrix into rows its cell reads from, gone with their scores when
// the type stops being judged.
import { describe, expect, it } from 'vitest'
import { counterIds } from '../../src/ops/newId'
import { validate } from '../../src/ops/validate'
import { project } from '../../src/ops/project'
import { buildBatch } from '../../src/ops/registry'
import { DELETE, OpsRefused, type OpCtx } from '../../src/ops/types'
import { ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { cleanCardType, cleanOwnCard } from '../../src/model/clean'
import { showOwnTypes } from '../../src/model/cardTypes'
import { entriesOf, unfoldOf } from '../../src/model/matrix'
import { typeText } from '../../src/agent/read/ownTypes'
import { ALICE, ID, fixtureWs, T } from './fixtures/ws'

type Ws = OpCtx['ws']
const at = (ws: Ws): OpCtx => ({ ws, actor: ALICE, now: T + 1000, newId: counterIds('new') })
const run = (ws: Ws, ops: { op: string; args: Record<string, unknown> }[]) => {
  const plans = buildBatch(at(ws), ops)
  expect(validate(plans, ws, ALICE)).toEqual({ ok: true })
  return { plans, ws: project(ws, plans) }
}
const refusal = (ws: Ws, ops: { op: string; args: Record<string, unknown> }[]) => {
  try {
    buildBatch(at(ws), ops)
  } catch (e) {
    expect(e).toBeInstanceOf(OpsRefused)
    return (e as OpsRefused).errors[0].message
  }
  throw new Error('not refused')
}

const OFFER = { op: 'create_card_type', args: { name: 'Offer', meaning: 'What we sell.', judged: true } }
const MUSTS = [
  { id: 'fast', text: 'Ready by noon' },
  { id: 'cheap', text: 'Under €10' },
]
function withOffer() {
  const { ws, plans } = run(fixtureWs(), [OFFER, { op: 'create_card', args: { type: 'ct-offer', plane: ID.planeA, title: 'Lunch box', fields: { criteria: MUSTS }, handle: '$c' } }])
  showOwnTypes((ws.cardTypes as CardTypeDoc[]).map(ownTypeDef))
  return { ws, card: plans[1].ids.$c as string }
}

describe('a made type judged on must-haves', () => {
  it('its card keeps them; its panel has the section; a matrix unfolds it into them', () => {
    const { ws, card } = withOffer()
    const c = ws.cards.find((x) => x.id === card)!
    expect(c.criteria).toEqual(MUSTS)
    const def = ownTypeDef(ws.cardTypes!.find((t) => t.id === 'ct-offer') as CardTypeDoc)
    expect(def.panel).toContain('list:criteria')
    expect(unfoldOf('ct-offer')).toBe('criteria')
    const rows = entriesOf({ type: 'ct-offer', items: [], unfold: 'criteria', open: [card] }, [c], undefined)
    expect(rows.map((e) => e.name)).toEqual(['Lunch box', 'Ready by noon', 'Under €10'])
  })

  it('a type not judged refuses them; bad ids, words missing, more than 8 refused with why', () => {
    const { ws, card } = withOffer()
    const plain = run(ws, [{ op: 'create_card_type', args: { name: 'Risk', meaning: 'x' } }, { op: 'create_card', args: { type: 'ct-risk', plane: ID.planeA, title: 'r', handle: '$r' } }])
    const risk = plain.plans[1].ids.$r as string
    expect(refusal(plain.ws, [{ op: 'update_card', args: { card: risk, fields: { criteria: MUSTS } } }])).toMatch(/isn't judged on must-haves/)
    expect(refusal(ws, [{ op: 'update_card', args: { card, fields: { criteria: [{ id: 'Bad Id', text: 'x' }] } } }])).toMatch(/isn't a must-have's id/)
    expect(refusal(ws, [{ op: 'update_card', args: { card, fields: { criteria: [{ id: 'a', text: ' ' }] } } }])).toMatch(/needs words/)
    expect(refusal(ws, [{ op: 'update_card', args: { card, fields: { criteria: Array.from({ length: 9 }, (_, i) => ({ id: `c${i}`, text: 'x' })) } } }])).toMatch(/at most 8/)
  })

  it('one taken off takes its scores in matrices with it', () => {
    const { ws, card } = withOffer()
    const m = run(ws, [{ op: 'create_piece', args: { kind: 'matrix', canvas: 'main', matrix: { rows: { type: 'ct-offer', unfold: true }, cols: { names: ['Anna'] } }, handle: '$m' } }])
    const mid = m.plans[0].ids.$m as string
    const scored = run(m.ws, [{ op: 'update_cell', args: { id: mid, row: 'Lunch box › Ready by noon', col: 'Anna', value: 2 } }]).ws
    expect(scored.cells.some((c) => c.matrixId === mid && c.row === `${card}~fast`)).toBe(true)
    const after = run(scored, [{ op: 'update_card', args: { card, fields: { criteria: [MUSTS[1]] } } }]).ws
    expect(after.cards.find((c) => c.id === card)!.criteria).toEqual([MUSTS[1]])
    expect(after.cells.some((c) => c.matrixId === mid && c.row === `${card}~fast`)).toBe(false)
  })

  it('switched off, every card’s must-haves go in the same step', () => {
    const { ws, card } = withOffer()
    const { plans, ws: after } = run(ws, [{ op: 'update_card_type', args: { type: 'ct-offer', judged: false } }])
    expect(plans[0].writes.find((w) => w.id === card)?.patch).toMatchObject({ criteria: DELETE })
    expect(after.cards.find((c) => c.id === card)!.criteria).toBeUndefined()
    expect(after.cardTypes!.find((t) => t.id === 'ct-offer')!.judged).toBeUndefined()
  })

  it('the cleaner keeps them only on a judged type’s card; the agent reads the ability', () => {
    const doc = cleanCardType({ id: 'ct-offer', tone: 'gold', name: 'Offer', judged: true }, T)!
    expect(doc.judged).toBe(true)
    const def = ownTypeDef({ ...doc, id: 'ct-offer' } as CardTypeDoc)
    expect(cleanOwnCard({ type: 'ct-offer', x: 0, y: 0, title: 'a', criteria: [{ id: 'ok', text: 'Fine' }, { id: 'Bad!', text: 'x' }] }, T, def)!.criteria).toEqual([{ id: 'ok', text: 'Fine' }])
    const plain = ownTypeDef({ id: 'ct-risk', tone: 'gold', name: 'Risk' } as CardTypeDoc)
    expect(cleanOwnCard({ type: 'ct-risk', x: 0, y: 0, title: 'a', criteria: [{ id: 'ok', text: 'Fine' }] }, T, plain)!.criteria).toBeUndefined()
    expect(typeText(def)).toContain('judged on must-haves')
  })
})
