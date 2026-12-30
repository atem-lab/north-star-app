// D-538 phase 4 step 1: what Test an idea's six had and a type as data lacked, given by a bundle's file and kept as
// the type changes: a `+` menu letter, the question an empty card asks, its notes' hint, and the roles `build` and
// `group` (a feature's and a package's).
import { describe, expect, it } from 'vitest'
import { ownTypeDef } from '../../src/model/ownTypes'
import { cleanCardType } from '../../src/model/clean'
import { keep, START } from '../../src/model/planeFilter'
import { forgetOwnTypes, showOwnTypes } from '../../src/model/cardTypes'
import type { Card } from '../../src/model/cards'

describe('a type’s letter, question and hint', () => {
  it('read from its doc, else as any type of its own', () => {
    const t = ownTypeDef({ id: 'ct-segment', name: 'Segment', tone: 'customer', letter: 'c', question: 'Who are they?', hint: 'What do they do all day?', role: 'build' })
    expect([t.letter, t.placeholder, t.notesHint, t.role, t.tone]).toEqual(['c', 'Who are they?', 'What do they do all day?', 'build', 'var(--type-customer)'])
    const plain = ownTypeDef({ id: 'ct-deal', name: 'Deal', tone: 'gold', letter: 'cc', role: 'boss' })
    expect([plain.letter, plain.placeholder, plain.notesHint, plain.role]).toEqual(['', 'Which deal?', 'What the source says, and where.', undefined])
  })
  it('kept by the cleaner, held to their limits', () => {
    const c = cleanCardType({ id: 'ct-p', name: 'P', tone: 'package', letter: 'k', question: 'x'.repeat(80), hint: 'Why.', role: 'group' }, 0)!
    expect([c.letter, c.question?.length, c.hint, c.role, c.tone]).toEqual(['k', 60, 'Why.', 'group', 'package'])
    expect(cleanCardType({ id: 'ct-p', name: 'P', tone: 'gold', letter: 'K' }, 0)!.letter).toBeUndefined()
  })
})

// D-538 phase 4 step 1: several values read as places, as a competitor's regions are.
describe('several values read as places', () => {
  it('a filter by Europe keeps a card in Germany, only on a field that says so', () => {
    const rival = (places?: true) => ownTypeDef({ id: 'ct-rival', name: 'Rival', tone: 'gold', fields: [{ key: 'where', label: 'Where', kind: 'choices' }], ...(places ? { places: ['where'] } : {}) })
    const card = (id: string, where: string[]) => ({ id, type: 'ct-rival', title: id, pieceId: 'p', x: 0, y: 0, values: { where } }) as unknown as Card
    const cards = [card('a', ['Germany']), card('b', ['US'])]
    const f = { ...START, choices: { 'ct-rival:where': ['Europe'] } }
    try {
      showOwnTypes([rival(true)])
      expect([...keep(cards, [], f)]).toEqual(['a'])
      showOwnTypes([rival()])
      expect([...keep(cards, [], f)]).toEqual([])
    } finally {
      forgetOwnTypes()
    }
    expect(cleanCardType({ id: 'ct-r', name: 'R', tone: 'gold', fields: [{ key: 'w', label: 'W', kind: 'choices' }, { key: 'x', label: 'X', kind: 'text' }], places: ['w', 'x', 'w', 'z'] }, 0)!.places).toEqual(['w'])
  })
})
