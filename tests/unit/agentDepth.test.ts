// The agent and cards that contain and count (D-536 step 6): the map and a card's line say a type's stage, what it
// counts and its parts, the numbers marked worked out; create_card_type and update_card_type take a stage, counts and
// parts; the preview's words say what changed.
import { describe, expect, it } from 'vitest'
import { fixtureDocs, wsFrom, ALICE, T, ID } from './fixtures/ws'
import { smallWs } from './fixtures/workspaces'
import { makeIds, search, workspaceMap } from '../../src/agent/read'
import { createCardType } from '../../src/ops/cardTypes'
import { typeChangeSaid } from '../../src/agent/typeWords'
import type { Card } from '../../src/model/cards'
import type { CardTypeDoc } from '../../src/model/ownTypes'
import type { OpCtx } from '../../src/ops/types'
import { withTypesOf } from '../../src/model/fromDocs'

const DEAL: CardTypeDoc = {
  id: 'ct-deal', name: 'Deal', tone: 'gold', createdAt: 1, parts: true,
  fields: [
    { key: 'stage', label: 'Stage', kind: 'choice', options: ['lead', 'proposal', 'won', 'lost'] },
    { key: 'worth', label: 'Worth', kind: 'money' },
  ],
  stage: { key: 'stage', means: { won: 'done', lost: 'stopped' } },
}
const ACCOUNT: CardTypeDoc = { id: 'ct-account', name: 'Account', tone: 'lime', createdAt: 2, counts: [{ what: 'count', over: 'linked', of: 'ct-deal', open: true }] }
const card = (id: string, type: string, title: string, values: Record<string, unknown> = {}, more = {}) => ({ id, type, pieceId: ID.planeA, title, x: 600, y: 400, values, createdAt: T, updatedAt: T, ...more }) as unknown as Card

function readWs() {
  const d = fixtureDocs()
  d.cardTypes = [DEAL, ACCOUNT] as never
  wsFrom(d)
  const base = smallWs()
  const cards = [card('acme01', 'ct-account', 'Acme'), card('deal01', 'ct-deal', 'Lunch for 40', { stage: 'proposal', worth: 18000 }, { stageAt: T - 12 * 86_400_000 }), card('deal02', 'ct-deal', 'Old one', { stage: 'lost' })]
  return { ...base, now: T, cardTypes: [DEAL, ACCOUNT], cards: [...base.cards, ...cards], edges: [...base.edges, { id: 'e-d1', fromId: 'deal01', toId: 'acme01', kind: 'relates' }, { id: 'e-d2', fromId: 'deal02', toId: 'acme01', kind: 'relates' }] as never }
}
const ctx = (): OpCtx => {
  const d = fixtureDocs()
  d.cardTypes = [DEAL, ACCOUNT] as never
  return { ws: wsFrom(d), actor: ALICE, now: T, newId: () => 'n' }
}

describe('the agent reads what cards contain and count', () => {
  it('the map says a type’s stage, its counts and its parts', () => {
    const ws = readWs()
    const m = withTypesOf(ws, () => workspaceMap(ws, makeIds())) as unknown
    const text = typeof m === 'string' ? m : (m as { text: string }).text
    expect(text).toContain('has parts')
    expect(text).toContain('stage: stage (lead todo, proposal going, won done, lost stopped)')
    expect(text).toMatch(/counts, worked out, never set: open deals \(count over linked of ct-deal, open only\)/)
  })
  it('a card says its stage and how long, and its counts as worked out', () => {
    const ws = readWs()
    const ids = makeIds()
    expect(withTypesOf(ws, () => search(ws, ids, { query: 'Lunch for 40' }).text)).toMatch(/proposal \(under way, 12d\) · Worth 18000 EUR/)
    expect(withTypesOf(ws, () => search(ws, ids, { query: 'Acme' }).text)).toContain('worked out, never set: 1 open deals')
  })
})

describe('the agent makes and changes them', () => {
  it('create_card_type takes a stage by its field’s label and counts', () => {
    const w = createCardType(ctx(), {
      name: 'Pitch',
      meaning: 'one pitch',
      fields: [{ label: 'Step', kind: 'choice', options: ['draft', 'sent', 'signed'] }],
      stage: { field: 'step' },
      counts: [{ what: 'count', over: 'linked', of: 'ct-deal' }],
    }).writes[0]
    expect(w.set?.stage).toEqual({ key: 'step' })
    expect(w.set?.counts).toEqual([{ what: 'count', over: 'linked', of: 'ct-deal' }])
    expect(() => createCardType(ctx(), { name: 'Pitch', meaning: 'x', stage: { field: 'nope' } })).toThrow(/isn't one of its fields/)
  })
  it('the preview says what changed', () => {
    const words = typeChangeSaid(ACCOUNT, { ...ACCOUNT, parts: true, counts: undefined }, 0, (t) => t)
    expect(words).toContain('has parts')
    expect(words).toContain('counts nothing')
  })
})
