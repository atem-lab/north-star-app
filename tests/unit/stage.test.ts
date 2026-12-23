// A card's stage (D-536, docs/specs/card-abilities.md step 1): one choice field of a type, each value meaning one of four
// things; the type keeps it through its field's changes, the card keeps when it moved, the face says how long.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { showOwnTypes, typeDef } from '../../src/model/cardTypes'
import { ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { ageWord, daysSince, meaningAt, meaningOf, stageOf, storedStage } from '../../src/model/stage'
import { cleanCardType } from '../../src/model/clean'
import { factsOf } from '../../src/model/cardFacts'
import { updateCardType } from '../../src/ops/cardTypes'
import { movesStage, updateCard } from '../../src/ops/cards'
import { fixtureDocs, wsFrom, ALICE, T } from './fixtures/ws'
import { isDelete, type OpCtx } from '../../src/ops/types'
import type { Card } from '../../src/model/cards'

const DEAL: CardTypeDoc = {
  id: 'ct-deal', name: 'Deal', tone: 'gold', createdAt: 1,
  fields: [
    { key: 'stage', label: 'Stage', kind: 'choice', options: ['lead', 'proposal', 'won', 'lost'], show: 'face' },
    { key: 'price', label: 'Price', kind: 'number', show: 'face' },
  ],
  stage: { key: 'stage', means: { won: 'done', lost: 'stopped' } },
}
const PLAIN: CardTypeDoc = { id: 'ct-plain', name: 'Plain', tone: 'lime', createdAt: 2, fields: [{ key: 'state', label: 'State', kind: 'choice', options: ['a', 'b', 'c'] }] }
const DAY = 86_400_000

const ctxOf = (cards: Card[] = []): OpCtx => {
  const d = fixtureDocs()
  d.cardTypes = [DEAL as never, PLAIN as never]
  const ws = wsFrom(d)
  ws.cards.push(...cards)
  let n = 0
  return { ws, actor: ALICE, now: T, newId: () => `n${n++}` }
}
const deal = (id: string, values: Record<string, string | number>, stageAt?: number) => ({ id, type: 'ct-deal', title: id, pieceId: 'p', x: 0, y: 0, values, ...(stageAt ? { stageAt } : {}) }) as unknown as Card

beforeAll(() => showOwnTypes([DEAL, PLAIN].map(ownTypeDef)))
afterEach(() => vi.useRealTimers())

describe('a stage read from a type', () => {
  it('gives every value a meaning: said, or by its place (first not started, last done, the rest under way)', () => {
    expect(ownTypeDef(DEAL).stage?.values).toEqual([
      { value: 'lead', means: 'todo' },
      { value: 'proposal', means: 'going' },
      { value: 'won', means: 'done' },
      { value: 'lost', means: 'stopped' },
    ])
    expect([0, 1, 2].map((i) => meaningAt(i, 3))).toEqual(['todo', 'going', 'done'])
  })
  it('only on a choice field the type has; a crafted meaning read by its place', () => {
    expect(stageOf({ key: 'price' }, DEAL.fields as never)).toBeUndefined()
    expect(stageOf({ key: 'nope' }, DEAL.fields as never)).toBeUndefined()
    expect(stageOf({ key: 'stage', means: { lead: 'soon' } }, DEAL.fields as never)?.values[0].means).toBe('todo')
  })
  it('stores only the meanings that differ from their place’s', () => {
    const read = ownTypeDef(DEAL).stage!
    expect(storedStage(read.key, read.values)).toEqual({ key: 'stage', means: { won: 'done', lost: 'stopped' } })
  })
  it('stands by the badge, not again as a row, nor taking a row’s room', () => {
    const t = ownTypeDef(DEAL)
    expect(t.face.head).toBe('stage')
    expect(t.face.rows).toEqual(['price'])
    const two = ownTypeDef({ ...DEAL, fields: [...DEAL.fields!, { key: 'closes', label: 'Closes', kind: 'date', show: 'face' }] })
    expect(two.face.rows).toEqual(['price', 'closes'])
    expect(() => updateCardType(ctxOf(), { type: 'ct-deal', add: [{ label: 'Closes', kind: 'date', show: 'face' }] })).not.toThrow()
  })
  it('the six have theirs in code: a feature’s status, a tested card’s validation', () => {
    expect(meaningOf(typeDef('feature').stage, 'building')).toBe('going')
    expect(meaningOf(typeDef('feature').stage, 'planned')).toBe('todo')
    expect(meaningOf(typeDef('problem').stage, 'invalidated')).toBe('stopped')
    expect(typeDef('competitor').stage).toBeUndefined()
  })
  it('comes over with a copied or imported type, against the fields that came', () => {
    expect(cleanCardType(DEAL as never, 1)?.stage).toEqual({ key: 'stage', means: { won: 'done', lost: 'stopped' } })
    expect(cleanCardType({ ...DEAL, fields: [DEAL.fields![1]] } as never, 1)?.stage).toBeUndefined()
  })
})

describe('a type’s stage changed', () => {
  it('is set on a choice field, its meanings checked', () => {
    const p = updateCardType(ctxOf(), { type: 'ct-plain', stage: { key: 'state', means: { c: 'stopped' } } })
    expect(p.writes[0].patch?.stage).toEqual({ key: 'state', means: { c: 'stopped' } })
    expect(() => updateCardType(ctxOf(), { type: 'ct-deal', stage: { key: 'price' } })).toThrow(/isn't a choice field/)
    expect(() => updateCardType(ctxOf(), { type: 'ct-deal', stage: { key: 'stage', means: { won: 'great' } } })).toThrow(/can mean/)
    expect(() => updateCardType(ctxOf(), { type: 'ct-deal', stage: { key: 'stage', means: { maybe: 'done' } } })).toThrow(/isn't one of/)
  })
  it('follows its field: a value renamed keeps its meaning, the field dropped takes it, null ends it', () => {
    const renamed = updateCardType(ctxOf(), { type: 'ct-deal', choices: [{ key: 'stage', rename: [{ from: 'lost', to: 'Lost' }] }] })
    expect(renamed.writes[0].patch?.stage).toEqual({ key: 'stage', means: { won: 'done', Lost: 'stopped' } })
    const dropped = updateCardType(ctxOf(), { type: 'ct-deal', drop: ['stage'] })
    expect(isDelete(dropped.writes[0].patch?.stage)).toBe(true)
    const off = updateCardType(ctxOf(), { type: 'ct-deal', stage: null })
    expect(isDelete(off.writes[0].patch?.stage)).toBe(true)
    expect(updateCardType(ctxOf(), { type: 'ct-deal', rename: [{ key: 'price', label: 'Worth' }] }).writes[0].patch?.stage).toBeUndefined()
  })
})

describe('a card moved to another stage', () => {
  it('keeps when, only when its stage value changes', () => {
    const c = deal('a', { stage: 'lead' })
    const ctx = ctxOf([c])
    expect(updateCard(ctx, { card: 'a', values: { stage: 'proposal' } }).writes[0].patch?.stageAt).toBe(T)
    expect(updateCard(ctx, { card: 'a', values: { stage: 'lead' } }).writes[0]?.patch?.stageAt).toBeUndefined()
    expect(updateCard(ctx, { card: 'a', values: { price: 9 } }).writes[0].patch?.stageAt).toBeUndefined()
    expect(movesStage({ id: 'f', type: 'feature', status: 'idea' } as unknown as Card, { status: 'building' })).toBe(true)
  })
  it('says how long it has been under way by the badge, never in a stage not started or done', () => {
    vi.useFakeTimers()
    vi.setSystemTime(T + 12 * DAY)
    const data = { evidence: [], competitorFeatures: [], edges: [] }
    const facts = factsOf([deal('a', { stage: 'proposal' }, T), deal('b', { stage: 'won' }, T), deal('c', { stage: 'proposal' })], data)
    expect(facts.get('a')?.head).toBe('proposal · 12d')
    expect(facts.get('b')?.head).toBe('won')
    expect(facts.get('c')?.head).toBe('proposal')
  })
  it('says the time short', () => {
    expect([0, 13, 20, 59, 90].map(ageWord)).toEqual(['0d', '13d', '2w', '8w', '3mo'])
    expect(daysSince(undefined, T)).toBeUndefined()
    expect(daysSince(T, T + DAY * 2.5)).toBe(2)
  })
})
