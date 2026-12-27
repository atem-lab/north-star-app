// One rule for confidence and progress for every type (D-538, founder-bundle.md §8 step 1.6): a planned card rests on
// the tested cards linked to it and what they solve, whatever its type; a card that holds and plans says `!` when
// something inside is invalidated; how far along its parts or members are is said for the six as for a made type.
import { afterEach, describe, expect, it } from 'vitest'
import { backing, confidenceFor, factsOf, suggestedOrder } from '../../src/model/cardFacts'
import { forgetOwnTypes, showOwnTypes } from '../../src/model/cardTypes'
import { ownTypeDef } from '../../src/model/ownTypes'
import type { Card } from '../../src/model/cards'
import type { Edge } from '../../src/data/edges'

const card = (id: string, type: string, more: Partial<Card> = {}): Card => ({ id, type: type as Card['type'], pieceId: 'p', title: id, x: 0, y: 0, ...more })
const edge = (from: Card, kind: string, to: Card): Edge => ({ id: `${from.id}-${kind}-${to.id}`, fromId: from.id, fromType: from.type, toId: to.id, toType: to.type, kind, pieceId: 'p' }) as Edge
const facts = (cards: Card[], edges: Edge[] = []) => factsOf(cards, { evidence: [], competitorFeatures: [], edges })

const BET = ownTypeDef({ id: 'ct-bet', name: 'Bet', tone: 'gold', plan: true })
const CLUE = ownTypeDef({ id: 'ct-clue', name: 'Clue', tone: 'lime', tested: true })
const CRATE = ownTypeDef({ id: 'ct-crate', name: 'Crate', tone: 'sand', plan: true, holds: true })

describe('one rule for confidence and progress', () => {
  afterEach(() => forgetOwnTypes())

  it('a feature and a made planned type rest alike: the tested cards linked to them and what those solve', () => {
    showOwnTypes([BET, CLUE])
    const idea = card('i', 'idea', { validation: 'validated' })
    const problem = card('pr', 'problem', { validation: 'validated' })
    const feature = card('f', 'feature')
    const bet = card('b', 'ct-bet')
    // (a made type's given fields read onto the card as toCards does)
    const clue = card('cl', 'ct-clue', { values: { validation: 'testing' }, validation: 'testing' })
    const cards = [idea, problem, feature, bet, clue]
    const edges = [edge(feature, 'inspired-by', idea), edge(idea, 'solves', problem), edge(bet, 'relates', idea), edge(clue, 'relates', bet)]
    expect(confidenceFor(feature, cards, edges)?.level).toBe('high')
    // The bet rests on the idea (and the problem it solves) and on the clue: (2 + 2 + 1) of 6.
    expect(confidenceFor(bet, cards, edges)).toMatchObject({ level: 'high' })
    expect(backing(bet, cards, edges).map((b) => [b.on.id, b.solves.map((s) => s.id)])).toEqual([
      ['i', ['pr']],
      ['cl', []],
    ])
    // A feature linked straight to a problem rests on it too, as any planned type does; `for` never counts.
    const customer = card('cu', 'customer', { validation: 'invalidated' })
    expect(confidenceFor(feature, [...cards, customer], [...edges, edge(feature, 'for', customer)])?.level).toBe('high')
    expect(confidenceFor(feature, [...cards, customer], [...edges, edge(feature, 'relates', customer)])?.level).toBe('broken')
  })

  it('a made planned type is ordered as a feature is: impact × confidence ÷ effort', () => {
    showOwnTypes([BET])
    const a = card('a', 'ct-bet', { values: { impact: 'high', effort: 'S' }, impact: 'high', effort: 'S' })
    const b = card('b', 'feature', { impact: 'low', effort: 'L' })
    const cards = [a, card('a2', 'ct-bet', { ...a, id: 'a2' }), b]
    const order = suggestedOrder(cards, cards, [])
    expect(order[0].card.id).toBe('a')
    expect(order.at(-1)!.card.id).toBe('b')
  })

  it('a made type that holds and plans says `!` when something inside is invalidated, as a package does', () => {
    showOwnTypes([CRATE])
    const bad = card('x', 'problem', { validation: 'invalidated' })
    for (const type of ['package', 'ct-crate']) {
      const holder = card('h', type, { memberIds: ['x'] })
      const f = facts([holder, bad]).get('h')!
      expect(f.clash).toBe(true)
      expect(f.sure).toBe('confidence broken')
    }
  })

  it('how far along: a feature by its parts, a package by its members, as a made type', () => {
    const f = card('f', 'feature')
    const done = card('f1', 'feature', { status: 'shipped' })
    const going = card('f2', 'feature', { status: 'building' })
    const cards = [f, done, going]
    expect(facts(cards, [edge(done, 'part-of', f), edge(going, 'part-of', f)]).get('f')!.progress).toMatchObject({ done: 1, all: 2 })
    const pkg = card('k', 'package', { memberIds: ['f1', 'f2'] })
    expect(facts([pkg, done, going]).get('k')!.progress).toMatchObject({ done: 1, all: 2 })
    // Nothing inside with a stage: nothing said.
    expect(facts([card('k2', 'package', { memberIds: ['r'] }), card('r', 'competitor')]).get('k2')!.progress).toBeUndefined()
  })
})
