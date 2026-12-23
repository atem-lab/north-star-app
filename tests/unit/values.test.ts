// Dates and money as a type's fields (D-536, docs/specs/card-abilities.md step 2): read as typed, kept one way, said
// near today and with the workspace's currency; a number turns into money and back, a date into text.
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { dateWord, moneyText, readDate, showCurrency, valueText } from '../../src/model/values'
import { ownTypeDef, SAFE_TURNS, type CardTypeDoc } from '../../src/model/ownTypes'
import { showOwnTypes } from '../../src/model/cardTypes'
import { ownValues } from '../../src/ops/ownCards'
import { cleanOwnCard } from '../../src/model/clean'
import { updateCardType } from '../../src/ops/cardTypes'
import { fixtureDocs, wsFrom, ALICE, T } from './fixtures/ws'
import type { OpCtx } from '../../src/ops/types'

const DEAL: CardTypeDoc = {
  id: 'ct-deal', name: 'Deal', tone: 'gold', createdAt: 1,
  fields: [
    { key: 'close', label: 'Closes', kind: 'date' },
    { key: 'worth', label: 'Worth', kind: 'money' },
    { key: 'seats', label: 'Seats', kind: 'number' },
  ],
}
const NOW = Date.UTC(2027, 2, 10, 15)

beforeAll(() => showOwnTypes([DEAL].map(ownTypeDef)))
afterEach(() => showCurrency(undefined))

describe('a date', () => {
  it('is read as typed and kept as YYYY-MM-DD; a day that isn’t, refused', () => {
    expect(readDate('2027-03-15')).toBe('2027-03-15')
    expect(readDate('15.3.2027')).toBe('2027-03-15')
    expect(readDate('15/03/2027')).toBe('2027-03-15')
    expect(readDate('31.2.2027')).toBeNull()
    expect(readDate('next week')).toBeNull()
  })
  it('is said near today, and by its day further off', () => {
    expect(['2027-03-10', '2027-03-11', '2027-03-09', '2027-03-15', '2027-03-05', '2027-03-31', '2027-07-01', '2026-12-01'].map((d) => dateWord(d, NOW))).toEqual([
      'today', 'tomorrow', 'yesterday', 'in 5d', '5d ago', 'in 3w', '1 jul', '1 dec 2026',
    ])
  })
})

describe('money', () => {
  it('is said in the workspace’s currency, short from ten thousand', () => {
    expect(moneyText(1200)).toBe('€1,200')
    expect(moneyText(18000)).toBe('€18K')
    showCurrency('USD')
    expect(moneyText(1_250_000)).toBe('$1.3M')
    showCurrency('XYZ')
    expect(moneyText(5)).toBe('€5')
  })
  it('is said by kind wherever a field is', () => {
    expect(valueText('money', 1200)).toBe('€1,200')
    expect(valueText('date', '2027-03-11', NOW)).toBe('tomorrow')
    expect(valueText('number', 3)).toBe('3')
  })
})

describe('a card’s date and money', () => {
  it('are written as kept: a date in either way, money with its sign or code', () => {
    const def = ownTypeDef(DEAL)
    expect(ownValues('t', def, { Closes: '15.3.2027', Worth: '€1.200,50', Seats: '4' })).toEqual({ close: '2027-03-15', worth: 1200.5, seats: 4 })
    expect(ownValues('t', def, { Worth: '1200 EUR' })).toEqual({ worth: 1200 })
    expect(() => ownValues('t', def, { Closes: 'soon' })).toThrow(/isn't a date/)
  })
  it('are cleaned on import by their kind', () => {
    const c = cleanOwnCard({ type: 'ct-deal', title: 'x', pieceId: 'p', x: 0, y: 0, values: { close: '2027-02-31', worth: '900', seats: 2 } }, 1, ownTypeDef(DEAL))
    expect((c as { values?: Record<string, unknown> })?.values).toEqual({ worth: 900, seats: 2 })
  })
  it('turn safely: a number into money and back, a date into text, never text into a date', () => {
    expect(SAFE_TURNS.number).toContain('money')
    expect(SAFE_TURNS.money).toContain('number')
    expect(SAFE_TURNS.date).toEqual(['text', 'long'])
    expect(SAFE_TURNS.text).not.toContain('date')
    const d = fixtureDocs()
    d.cardTypes = [DEAL as never]
    const ctx: OpCtx = { ws: wsFrom(d), actor: ALICE, now: T, newId: () => 'n' }
    expect((updateCardType(ctx, { type: 'ct-deal', turn: [{ key: 'seats', kind: 'money' }] }).writes[0].patch?.fields as { kind: string }[])[2].kind).toBe('money')
  })
})
