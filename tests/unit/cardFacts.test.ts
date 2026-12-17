// A card's head, right of its badge (D-499 §4, step 3.6): read from its type's face slot, the six as before.
import { afterEach, describe, expect, it } from 'vitest'
import { factsOf } from '../../src/model/cardFacts'
import { setOwnTypes } from '../../src/model/cardTypes'
import { ownTypeDef } from '../../src/model/ownTypes'
import type { Card } from '../../src/model/cards'

const none = { evidence: [], competitorFeatures: [], edges: [] }
const card = (type: string, more: Partial<Card> = {}): Card => ({ id: `c-${type}`, type: type as Card['type'], pieceId: 'p', title: 'x', x: 0, y: 0, ...more })
const headOf = (c: Card) => factsOf([c], none).get(c.id)?.head

describe('a card’s head', () => {
  afterEach(() => setOwnTypes([]))

  it('a tested type shows its status, `!` when the evidence disagrees', () => {
    expect(headOf(card('problem', { validation: 'testing' }))).toBe('testing')
    expect(headOf(card('customer', { validation: 'validated' }))).toBe('validated !')
    expect(headOf(card('idea'))).toBeUndefined()
  })

  it('a competitor its first two regions and how many more', () => {
    expect(headOf(card('competitor', { regions: ['US', 'Germany', 'Europe'] }))).toBe('US · Germany +1')
    expect(headOf(card('competitor', { regions: [] }))).toBeUndefined()
  })

  it('a feature its priority', () => {
    expect(headOf(card('feature', { priority: 'P1' }))).toBe('P1')
    expect(headOf(card('feature'))).toBeUndefined()
  })

  it('a package its impact and effort', () => {
    expect(headOf(card('package', { impact: 'high', effort: 'low' }))).toBe('impact high · low')
  })

  it('a workspace’s own type the field its face puts there, from `values`', () => {
    const def = ownTypeDef({ id: 'ct-rev', name: 'Revenue', tone: 'slate', fields: [{ key: 'amount', label: 'Amount', kind: 'text' }] })
    setOwnTypes([{ ...def, face: { ...def.face, head: 'amount' } }])
    expect(headOf(card('ct-rev', { values: { amount: '€1bn' } }))).toBe('€1bn')
    setOwnTypes([def])
    expect(headOf(card('ct-rev', { values: { amount: '€1bn' } }))).toBeUndefined()
  })
})
