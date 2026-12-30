// What a card counts (D-536, docs/specs/card-abilities.md step 3): closed sentences on a type, worked out when read from
// links, members, parts and rows; never stored; each keeping the cards behind it.
import { beforeAll, describe, expect, it } from 'vitest'
import { showOwnTypes } from '../../src/model/cardTypes'
import { ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { countFor, countsOf, countWords, countWorld } from '../../src/model/counts'
import { cleanCardType } from '../../src/model/clean'
import { factsOf } from '../../src/model/cardFacts'
import { updateCardType } from '../../src/ops/cardTypes'
import { fixtureDocs, wsFrom, ALICE, T } from './fixtures/ws'
import type { OpCtx } from '../../src/ops/types'
import type { Card } from '../../src/model/cards'
import type { Edge } from '../../src/model/edges'

const DEAL: CardTypeDoc = {
  id: 'ct-deal', name: 'Deal', tone: 'gold', createdAt: 1,
  fields: [
    { key: 'stage', label: 'Stage', kind: 'choice', options: ['lead', 'proposal', 'won', 'lost'] },
    { key: 'worth', label: 'Worth', kind: 'money' },
  ],
  stage: { key: 'stage', means: { won: 'done', lost: 'stopped' } },
}
const ACCOUNT: CardTypeDoc = {
  id: 'ct-account', name: 'Account', tone: 'lime', createdAt: 2,
  counts: [
    { what: 'count', over: 'linked', of: 'ct-deal', open: true },
    { what: 'sum', over: 'linked', of: 'ct-deal', field: 'worth', words: 'in play' },
    { what: 'done', over: 'linked', of: 'ct-deal' },
  ],
}
const card = (id: string, type: string, values?: Record<string, unknown>) => ({ id, type, title: id, pieceId: 'p', x: 0, y: 0, ...(values ? { values } : {}) }) as unknown as Card
const edge = (fromId: string, toId: string, kind = 'relates') => ({ id: `${fromId}-${toId}`, fromId, toId, kind }) as unknown as Edge

const ACME = card('acme', 'ct-account')
const DEALS = [card('d1', 'ct-deal', { stage: 'lead', worth: 20000 }), card('d2', 'ct-deal', { stage: 'won', worth: 40000 }), card('d3', 'ct-deal', { stage: 'lost', worth: 5000 }), card('d4', 'ct-deal', { stage: 'proposal' })]
const EDGES = [...DEALS.map((d) => edge(d.id, 'acme')), edge('d1', 'other')]

beforeAll(() => showOwnTypes([DEAL, ACCOUNT].map(ownTypeDef)))

describe('a count as stored', () => {
  it('is read whole or left out: a sum names its field, done is never over rows, three at most', () => {
    expect(countsOf([{ what: 'sum', over: 'linked' }, { what: 'done', over: 'rows' }, { what: 'pile', over: 'linked' }, 'x'])).toEqual([])
    expect(countsOf([{ what: 'count', over: 'rows', of: 'ct-deal', open: true, kind: 'solves' }])).toEqual([{ what: 'count', over: 'rows' }])
    expect(countsOf(Array(5).fill({ what: 'count', over: 'parts' }))).toHaveLength(3)
  })
  it('says itself when not told: its type’s plural, open ones, a sum by its field', () => {
    expect(countsOf(ACCOUNT.counts).map((c) => countWords(c))).toEqual(['open deals', 'in play', 'done'])
    expect(countWords({ what: 'sum', over: 'linked', of: 'ct-deal', field: 'worth' })).toBe('worth')
    expect(countWords({ what: 'count', over: 'members' })).toBe('inside')
  })
})

describe('a count worked out', () => {
  // Worked out in the tests, once the types are shown (beforeAll).
  const counted = () => countsOf(ACCOUNT.counts).map((c) => countFor(ACME, c, countWorld([ACME, ...DEALS], EDGES)))
  it('counts what is linked to it of a type, the open ones only when asked', () => {
    const [open] = counted()
    expect(open.value).toBe('2')
    expect(open.cards.map((c) => c.id)).toEqual(['d1', 'd4'])
  })
  it('adds up money in the workspace’s currency, and done of all leaves the stopped out', () => {
    const [, worth, done] = counted()
    expect(worth.value).toBe('€65K')
    expect(done.value).toBe('1/3')
  })
  it('is on the card’s facts, worked out over every card of the workspace', () => {
    const facts = factsOf([ACME], { evidence: [], competitorFeatures: [], edges: EDGES as never, all: [ACME, ...DEALS] })
    expect(facts.get('acme')?.counted?.map((k) => `${k.value} ${k.words}`)).toEqual(['2 open deals', '€65K in play', '1/3 done'])
  })
  it('counts members, parts and rows', () => {
    const box = { ...card('box', 'ct-account'), memberIds: ['d1', 'd2', 'gone'] } as Card
    const w = countWorld([box, ...DEALS], [edge('d3', 'box', 'part-of')], [{ id: 'r1', cardId: 'box', name: 'a', values: { n: 3 } }, { id: 'r2', cardId: 'box', name: 'b', values: { n: 4 } }] as never)
    expect(countFor(box, { what: 'count', over: 'members' }, w).value).toBe('2')
    expect(countFor(box, { what: 'count', over: 'parts' }, w).value).toBe('1')
    expect(countFor(box, { what: 'count', over: 'rows' }, w).value).toBe('2')
    expect(countFor(box, { what: 'sum', over: 'rows', field: 'n' }, w, { lists: [] }).value).toBe('7')
  })
})

describe('a type’s counts changed', () => {
  const ctx = (): OpCtx => {
    const d = fixtureDocs()
    d.cardTypes = [DEAL as never, { ...ACCOUNT, counts: undefined } as never]
    return { ws: wsFrom(d), actor: ALICE, now: T, newId: () => 'n' }
  }
  it('are written whole, checked against the workspace’s types and fields', () => {
    const plan = updateCardType(ctx(), { type: 'ct-account', counts: ACCOUNT.counts })
    expect(plan.writes[0].patch?.counts).toEqual(countsOf(ACCOUNT.counts))
    expect(() => updateCardType(ctx(), { type: 'ct-account', counts: [{ what: 'sum', over: 'linked', of: 'ct-deal', field: 'stage' }] })).toThrow(/isn't a number or money field/)
    expect(() => updateCardType(ctx(), { type: 'ct-account', counts: [{ what: 'count', over: 'linked', of: 'ct-nope' }] })).toThrow(/isn't a card type here/)
    expect(() => updateCardType(ctx(), { type: 'ct-account', counts: [{ what: 'count', over: 'members' }] })).toThrow(/holds no cards/)
    expect(() => updateCardType(ctx(), { type: 'ct-account', counts: Array(4).fill({ what: 'count', over: 'linked' }) })).toThrow(/at most 3/)
  })
  it('come over in a copy as read', () => {
    expect(cleanCardType({ ...ACCOUNT, counts: [...ACCOUNT.counts!, { what: 'sum', over: 'linked' }] }, 1)?.counts).toEqual(countsOf(ACCOUNT.counts))
  })
})

// Contains (D-536 step 4): parts for any type, and progress worked out from what is inside.
describe('what is inside a card', () => {
  const STEP: CardTypeDoc = { ...DEAL, id: 'ct-step', name: 'Step', parts: true, createdAt: 3 }
  const CREW: CardTypeDoc = { id: 'ct-crew', name: 'Crew', tone: 'sand', holds: true, createdAt: 4 }
  beforeAll(() => showOwnTypes([DEAL, ACCOUNT, STEP, CREW].map(ownTypeDef)))
  it('any type may have parts: switched on, its panel adds them and they fold inside', () => {
    const t = ownTypeDef(STEP)
    expect(t.abilities.parts).toBe(true)
    expect(t.panel).toContain('parts')
    expect(ownTypeDef(DEAL).abilities.parts).toBe(false)
    expect(cleanCardType(STEP, 1)?.parts).toBe(true)
  })
  it('is how far along: done of all by their stage, the stopped left out', () => {
    const top = card('top', 'ct-step', { stage: 'proposal' })
    const parts = [card('p1', 'ct-step', { stage: 'won' }), card('p2', 'ct-step', { stage: 'lead' }), card('p3', 'ct-step', { stage: 'lost' })]
    const facts = factsOf([top, ...parts], { evidence: [], competitorFeatures: [], edges: parts.map((p) => edge(p.id, 'top', 'part-of')) as never })
    expect(facts.get('top')?.progress).toMatchObject({ done: 1, all: 2 })
    const crew = { ...card('crew', 'ct-crew'), memberIds: ['p1', 'p2'] } as Card
    expect(factsOf([crew, ...parts], { evidence: [], competitorFeatures: [], edges: [] }).get('crew')?.progress).toMatchObject({ done: 1, all: 2 })
    // Nothing inside with a stage: no progress said.
    const plain = { ...card('plain', 'ct-crew'), memberIds: ['acme'] } as Card
    expect(factsOf([plain, ACME], { evidence: [], competitorFeatures: [], edges: [] }).get('plain')?.progress).toBeUndefined()
  })
  it('is switched on and off by update_card_type, one step', () => {
    const d = fixtureDocs()
    d.cardTypes = [DEAL as never]
    const ctx: OpCtx = { ws: wsFrom(d), actor: ALICE, now: T, newId: () => 'n' }
    expect(updateCardType(ctx, { type: 'ct-deal', parts: true }).writes[0].patch?.parts).toBe(true)
    expect(updateCardType(ctx, { type: 'ct-deal', parts: false }).writes).toHaveLength(0)
  })
})

// The bundles ship theirs (D-536 step 5): each count reads whole, names a type its bundle or the six has, and a sum one
// of that type's number or money fields; each stage one of its choice fields.
describe('the bundles’ stages and counts', async () => {
  const { PACK_TYPES } = await import('../../src/model/packs/more')
  const FOUNDER_PACK = (await import('../../src/model/packs/founder')).founderPack()
  for (const [bundle, types] of Object.entries(PACK_TYPES))
    it(`${bundle}: every count and stage is whole`, () => {
      const known = new Map([...FOUNDER_PACK.map((t) => [t.id, t.fields] as const), ...types.map((t) => [t.id, ownTypeDef(t).fields] as const)])
      for (const t of types) {
        expect(countsOf(t.counts)).toEqual(t.counts ?? [])
        expect(cleanCardType(t, 1)?.counts).toEqual(t.counts?.length ? t.counts : undefined)
        for (const c of t.counts ?? []) {
          if (c.of) expect(known.has(c.of), `${t.id} counts ${c.of}`).toBe(true)
          if (c.what === 'sum') expect(['number', 'money']).toContain(known.get(c.of!)?.find((f) => f.key === c.field)?.kind)
          if (c.over === 'members') expect(t.holds).toBe(true)
        }
        if (t.stage) expect(ownTypeDef(t).stage?.key).toBe(t.stage.key)
      }
    })
})
