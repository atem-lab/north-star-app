// What a made type is like (D-525, docs/specs/card-types.md §9 phase 11). First, what must not move: the six's links,
// panels, card lines and starting points, as they were the day before the phase.
import { afterEach, describe, expect, it } from 'vitest'
import { linksLacking, readOwnTypes, typeText } from '../../src/agent/read/ownTypes'
import { makeIds } from '../../src/agent/read/ids'
import { query } from '../../src/agent/read/tools'
import { loadFixture } from '../../evals/fixtures'
import { confidenceFor, factsOf } from '../../src/model/cardFacts'
import { ALL_TYPES, type AnyType } from '../../src/model/cards'
import { forgetOwnTypes, linkKindFor, panelOf, typeDef } from '../../src/model/cardTypes'
import { linkWord } from '../../src/model/linkWord'
import { withTypesOf } from '../../src/model/fromDocs'
import { boxPatch, placeOf, columnsOf, typesOfField } from '../../src/model/kanbanCards'
import { templatesFor } from '../../src/bundles/setups'
import { entriesOf, nounOf } from '../../src/model/matrix'
// The templates with Founder installed: the app's own and its setups (D-538 step 6), as they were before.
const FOUNDER = new Set(['founder'])
const TABLES = templatesFor('table', FOUNDER)
const MATRICES = templatesFor('matrix', FOUNDER)
const KANBAN_TEMPLATES = templatesFor('deck', FOUNDER)
import { untested } from '../../src/model/tasks'
import { counterIds } from '../../src/ops/newId'
import { project } from '../../src/ops/project'
import { buildBatch } from '../../src/ops/registry'
import { OpsRefused, type OpCtx } from '../../src/ops/types'
import { validate } from '../../src/ops/validate'
import { ALICE, fixtureDocs, ID, T, wsFrom } from './fixtures/ws'

type Steps = Parameters<typeof buildBatch>[1]
const COMPLAINT = { op: 'create_card_type', args: { name: 'Complaint', meaning: 'what people tell us is wrong', tested: true, fields: [{ label: 'Channel' }] } }
const card = (type: string, title: string, more: Record<string, unknown> = {}) => ({ op: 'create_card', args: { type, plane: ID.planeA, title, ...more } })
// Steps run one batch after another, each checked as the app checks it, the workspace's own types known after each.
function after(...batches: Steps[]) {
  const ctx: OpCtx = { ws: wsFrom(fixtureDocs()), actor: ALICE, now: T + 1000, newId: counterIds('new') }
  let ws = ctx.ws
  const run = (steps: Steps) => {
    const plans = buildBatch({ ...ctx, ws }, steps)
    expect(validate(plans, ws, ctx.actor)).toEqual({ ok: true })
    ws = project(ws, plans)
    return plans
  }
  for (const b of batches) run(b)
  const at = (title: string) => ws.cards.find((c) => c.title === title)!
  return { run, ws: () => ws, at }
}
const refusal = (run: () => unknown) => {
  try {
    run()
  } catch (e) {
    expect(e).toBeInstanceOf(OpsRefused)
    return (e as OpsRefused).errors[0]
  }
  throw new Error('not refused')
}
const PROOF = { kind: 'interview', text: 'Three said it in one week', stance: 'supports' }

afterEach(() => forgetOwnTypes())

describe('the six, as before', () => {
  it('link, show and say the same', () => {
    expect(ALL_TYPES.map((a) => `${a}: ${ALL_TYPES.map((b) => linkKindFor(a, b)).join(' ')}`)).toMatchSnapshot('links')
    expect(Object.fromEntries(ALL_TYPES.map((t) => [t, panelOf(typeDef(t))]))).toMatchSnapshot('panels')
    const ws = wsFrom(fixtureDocs())
    expect([...factsOf(ws.cards, ws)].map(([id, f]) => [id, f])).toMatchSnapshot('lines')
  })
  it('start the same', () => {
    const ids = () => {
      let n = 0
      return () => `n${n++}`
    }
    expect(TABLES.map((t) => [t.key, t.setup(ids())])).toMatchSnapshot('tables')
    expect(MATRICES.map((t) => [t.key, t.setup(ids())])).toMatchSnapshot('matrices')
    expect(KANBAN_TEMPLATES.map((t) => [t.key, t.setup()])).toMatchSnapshot('decks')
  })
})

describe('a type that can be tested', () => {
  it('has a status and evidence as a problem does, the status kept in its values', () => {
    const w = after([COMPLAINT], [card('ct-complaint', 'Cold bread', { fields: { validation: 'testing', Channel: 'mail' }, evidence: [PROOF] })])
    const c = w.at('Cold bread')
    expect([c.validation, c.values]).toEqual(['testing', { validation: 'testing', channel: 'mail' }])
    expect(w.ws().evidence.find((e) => e.nodeId === c.id)?.nodeType).toBe('ct-complaint')
    withTypesOf(w.ws(), () => {
      expect(untested(c)).toBe(true)
      expect(factsOf(w.ws().cards, w.ws()).get(c.id)).toMatchObject({ head: 'testing', proof: { supports: 1, contradicts: 0 } })
      expect(panelOf(typeDef('ct-complaint')).slice(0, 2)).toEqual(['status', 'evidence'])
      expect(typesOfField('status')).toContain('ct-complaint')
      expect(placeOf(c, 'status', columnsOf('status', [c]))).toBe('testing')
      expect(boxPatch(c, 'status', 'validated')).toEqual({ values: { validation: 'validated' } })
      expect(typeText(typeDef('ct-complaint'))).toMatch(/tested/)
      expect(typeText(typeDef('ct-complaint'))).not.toMatch(/status choice/)
    })
  })

  it('a copy and a merged card keep it, and a type changed to and from it carries it', () => {
    const w = after([COMPLAINT], [card('ct-complaint', 'Cold bread', { fields: { validation: 'testing' }, evidence: [PROOF] }), card('ct-complaint', 'Bread is cold')])
    w.run([{ op: 'merge_cards', args: { keep: w.at('Bread is cold').id, merge: [w.at('Cold bread').id] } }])
    expect(w.at('Bread is cold').validation).toBe('testing')
    w.run([{ op: 'change_card_type', args: { card: w.at('Bread is cold').id, to: 'problem' } }])
    expect([w.at('Bread is cold').type, w.at('Bread is cold').validation]).toEqual(['problem', 'testing'])
    expect(w.ws().evidence.find((e) => e.nodeId === w.at('Bread is cold').id)?.nodeType).toBe('problem')
    w.run([{ op: 'change_card_type', args: { card: w.at('Bread is cold').id, to: 'ct-complaint' } }])
    expect(w.at('Bread is cold')).toMatchObject({ type: 'ct-complaint', validation: 'testing', values: { validation: 'testing' } })
    expect(w.ws().evidence.some((e) => e.nodeId === w.at('Bread is cold').id && e.nodeType === 'ct-complaint')).toBe(true)
  })

  it('switched off, the statuses and the evidence go in the same step', () => {
    const w = after([COMPLAINT], [card('ct-complaint', 'Cold bread', { fields: { validation: 'testing', Channel: 'mail' }, evidence: [PROOF] })])
    const id = w.at('Cold bread').id
    expect(w.run([{ op: 'update_card_type', args: { type: 'ct-complaint', tested: false } }])).toHaveLength(1)
    expect([w.at('Cold bread').validation, w.at('Cold bread').values]).toEqual([undefined, { channel: 'mail' }])
    expect(w.ws().evidence.some((e) => e.nodeId === id)).toBe(false)
  })

  it("isn't given beside a field called status, and evidence on a type that isn't tested is refused", () => {
    const w = after([{ op: 'create_card_type', args: { name: 'Deal', meaning: 'x', fields: [{ label: 'Status' }] } }], [card('ct-deal', 'Rewe')])
    expect(refusal(() => w.run([{ op: 'update_card_type', args: { type: 'ct-deal', tested: true } }])).message).toMatch(/Status/)
    const plans = buildBatch({ ws: w.ws(), actor: ALICE, now: T, newId: counterIds('x') }, [{ op: 'create_evidence', args: { card: w.at('Rewe').id, ...PROOF } }])
    expect(validate(plans, w.ws(), ALICE).ok).toBe(false)
  })

  it('with a plan too, the status leads and the priority stands at the foot', () => {
    const w = after([{ op: 'create_card_type', args: { name: 'Test', meaning: 'x', plan: true, tested: true } }])
    const t = withTypesOf(w.ws(), () => typeDef('ct-test'))
    expect([t.face.head, t.face.foot, t.fields.map((f) => f.key)]).toEqual(['validation', ['priority', 'impact', 'effort'], ['priority', 'impact', 'effort', 'validation']])
  })
})

const LIKE = [
  { op: 'create_card_type', args: { name: 'Complaint', meaning: 'what people tell us is wrong', role: 'pain' } },
  { op: 'create_card_type', args: { name: 'Experiment', meaning: 'a thing we try', role: 'bet' } },
  { op: 'create_card_type', args: { name: 'Substitute', meaning: 'what they use instead', role: 'rival' } },
  { op: 'create_card_type', args: { name: 'Segment', meaning: 'who', role: 'who' } },
  { op: 'create_card_type', args: { name: 'Deal', meaning: 'plain' } },
]

describe('a type like one of the six', () => {
  it('like a problem or an idea it is tested too, unless told not to be', () => {
    const w = after([...LIKE, { op: 'create_card_type', args: { name: 'Pain', meaning: 'x', role: 'pain', tested: false } }])
    expect(w.ws().cardTypes!.map((t) => [t.id, t.role, t.tested])).toEqual([
      ['ct-complaint', 'pain', true],
      ['ct-deal', undefined, undefined],
      ['ct-experiment', 'bet', true],
      ['ct-pain', 'pain', undefined],
      ['ct-segment', 'who', undefined],
      ['ct-substitute', 'rival', undefined],
    ])
    w.run([{ op: 'update_card_type', args: { type: 'ct-deal', role: 'bet' } }])
    expect(w.ws().cardTypes!.find((t) => t.id === 'ct-deal')).toMatchObject({ role: 'bet', tested: true })
    // No longer like an idea, it stays tested: that is its own tick.
    w.run([{ op: 'update_card_type', args: { type: 'ct-deal', role: null } }])
    expect(w.ws().cardTypes!.find((t) => t.id === 'ct-deal')).toMatchObject({ tested: true })
  })

  it('links as the six do between what each is like', () => {
    const w = after(LIKE)
    withTypesOf(w.ws(), () => {
      const kinds = [
        ['ct-experiment', 'ct-complaint'],
        ['ct-experiment', 'problem'],
        ['idea', 'ct-complaint'],
        ['ct-substitute', 'ct-experiment'],
        ['feature', 'ct-experiment'],
        ['ct-complaint', 'customer'],
        ['ct-complaint', 'ct-segment'],
        ['ct-deal', 'ct-complaint'],
        ['ct-complaint', 'problem'],
      ] as [AnyType, AnyType][]
      expect(kinds.map(([a, b]) => linkKindFor(a, b))).toEqual(['solves', 'solves', 'solves', 'competes-with', 'inspired-by', 'for', 'for', 'relates', 'relates'])
      const e = { fromId: 'x', fromType: 'feature', toId: 'y', toType: 'ct-experiment', kind: 'inspired-by' } as const
      expect([linkWord(e, 'x'), linkWord(e, 'y')]).toEqual(['inspired by', 'features'])
    })
  })

  it('its own word for a link comes before what it is like', () => {
    const w = after([...LIKE, { op: 'create_card_type', args: { name: 'Pilot', meaning: 'x', role: 'bet', links: [{ to: 'ct-complaint', kind: 'relates' }] } }])
    withTypesOf(w.ws(), () => expect([linkKindFor('ct-pilot' as AnyType, 'ct-complaint' as AnyType), linkKindFor('ct-pilot' as AnyType, 'problem')]).toEqual(['relates', 'solves']))
  })

  it('both panels offer the link, and the card of the problem counts it', () => {
    const w = after(LIKE, [card('ct-complaint', 'Cold bread'), card('ct-experiment', 'Warm boxes')], [])
    w.run([{ op: 'link', args: { from: w.at('Warm boxes').id, to: w.at('Cold bread').id } }])
    withTypesOf(w.ws(), () => {
      const adds = (t: string) => panelOf(typeDef(t as AnyType)).flatMap((i) => (typeof i !== 'string' && 'links' in i ? [`${i.links}: ${i.add.types.join(' ')}`] : []))
      expect(adds('ct-complaint')).toEqual(['competed for: competitor ct-substitute', 'solved by: idea ct-experiment', 'for: customer', 'for: ct-segment'])
      expect(adds('ct-experiment')).toEqual(['solves: problem ct-complaint', 'competed for: competitor ct-substitute', 'features: feature', 'for: customer', 'for: ct-segment'])
      expect(adds('problem')).toEqual(['for: customer', 'competed for: competitor ct-substitute', 'solved by: idea ct-experiment', 'for: ct-segment'])
      expect(adds('competitor')).toEqual(expect.arrayContaining(['competes · problems: problem ct-complaint', 'competes · ideas: idea ct-experiment']))
      const facts = factsOf(w.ws().cards, w.ws())
      expect([facts.get(w.at('Cold bread').id)!.meta, facts.get(w.at('Warm boxes').id)!.meta]).toEqual(['1 solve it · vs 0', 'solves 1 · 0 features'])
    })
  })

  it('what one of the six needs is met by a type like it', () => {
    const w = after(LIKE, [card('ct-complaint', 'Cold bread'), card('idea', 'Warm boxes')])
    const lacks = () => linksLacking(w.at('Warm boxes'), w.ws().edges, new Map(w.ws().cards.map((c) => [c.id, c])), new Map(readOwnTypes(w.ws()).map((t) => [t.id, t]))).map((r) => r.to)
    expect(lacks()).toEqual(['problem'])
    w.run([{ op: 'link', args: { from: w.at('Warm boxes').id, to: w.at('Cold bread').id } }])
    expect(lacks()).toEqual([])
  })

  it('a feature rests on one like an idea, as sure as it is', () => {
    const w = after(LIKE, [card('feature', 'Box'), card('ct-experiment', 'Warm boxes', { fields: { validation: 'validated' }, evidence: [PROOF] })])
    w.run([{ op: 'link', args: { from: w.at('Box').id, to: w.at('Warm boxes').id } }])
    withTypesOf(w.ws(), () => expect(confidenceFor(w.at('Box'), w.ws().cards, w.ws().edges)?.level).toBe('high'))
  })

  it('a type that holds cards says what is in it', () => {
    const w = after([{ op: 'create_card_type', args: { name: 'Round', meaning: 'x', holds: true } }], [card('problem', 'Cold'), card('ct-round', 'March'), card('ct-round', 'April')])
    w.run([{ op: 'update_card', args: { card: w.at('March').id, fields: { memberIds: [w.at('Cold').id] } } }])
    withTypesOf(w.ws(), () => {
      const facts = factsOf(w.ws().cards, w.ws())
      expect([facts.get(w.at('March').id)!.meta, facts.get(w.at('April').id)!.meta]).toEqual(['1 problem', 'nothing inside'])
    })
  })
})

describe('starting points with types like the six', () => {
  const start = (w: ReturnType<typeof after>) =>
    withTypesOf(w.ws(), () => ({ table: TABLES.find((t) => t.key === 'competitors')!.setup(), compare: MATRICES.find((t) => t.key === 'compare')!.setup(), pain: MATRICES.find((t) => t.key === 'pain')!.setup() }))

  it('take every type like those they compare', () => {
    const w = after(LIKE, [card('ct-substitute', 'Pen and paper'), card('ct-complaint', 'Cold bread')])
    const { table, compare, pain } = start(w)
    expect(table.rows.rules[0].values).toEqual(['competitor', 'ct-substitute'])
    expect([compare.rows.type, compare.rows.also, compare.cols.also, pain.rows.also, pain.cols.also]).toEqual(['feature', undefined, ['ct-substitute'], ['ct-complaint'], ['ct-segment']])
    withTypesOf(w.ws(), () => {
      const names = entriesOf(compare.cols, w.ws().cards, []).map((e) => e.name)
      expect(names).toContain('Pen and paper')
      expect(names.length).toBe(w.ws().cards.filter((c) => c.type === 'competitor').length + 1)
      expect(nounOf(compare.cols)).toBe('competitors, substitutes')
    })
  })

  it('an axis takes another type by hand, and lets it go when its own type changes', () => {
    const w = after(LIKE, [card('ct-substitute', 'Pen and paper')])
    const axis = () => w.ws().pieces.find((p) => p.id === ID.matrix)!.matrix!.cols
    w.run([{ op: 'update_matrix', args: { id: ID.matrix, cols: { also: ['Substitute'] } } }])
    expect(axis().also).toEqual(['ct-substitute'])
    w.run([{ op: 'update_matrix', args: { id: ID.matrix, cols: { type: 'problem' } } }])
    expect(axis().also).toBeUndefined()
    expect(refusal(() => w.run([{ op: 'update_matrix', args: { id: ID.matrix, cols: { also: ['idea'] } } }])).message).toMatch(/own types/)
  })
})

describe('a type like a competitor lists its features', () => {
  const SUB = { op: 'create_card_type', args: { name: 'Substitute', meaning: 'what they use instead', role: 'rival', list: { one: 'Price' } } }
  const listed = () => {
    const w = after([SUB], [card('ct-substitute', 'Pen and paper'), card('feature', 'Offline notes')])
    w.run([{ op: 'create_competitor_feature', args: { competitor: w.at('Pen and paper').id, name: 'Works anywhere', category: 'Use', ours: w.at('Offline notes').id } }])
    return w
  }
  const mine = (w: ReturnType<typeof after>) => ({ features: w.ws().competitorFeatures.filter((f) => f.competitorId === w.at('Pen and paper').id).map((f) => f.name), matches: w.ws().competitorFeatures.filter((f) => f.competitorId === w.at('Pen and paper').id && f.ours).length })

  it('matched to ours, beside a list of its own', () => {
    const w = listed()
    expect(mine(w)).toEqual({ features: ['Works anywhere'], matches: 1 })
    withTypesOf(w.ws(), () => {
      const t = typeDef('ct-substitute')
      expect(t.lists.map((l) => [l.key, l.onFace])).toEqual([['features', true], ['rows', false]])
      expect(panelOf(t).filter((i) => typeof i === 'string')).toEqual(['list:features', 'list:rows'])
      expect(factsOf(w.ws().cards, w.ws()).get(w.at('Pen and paper').id)!.meta).toBe('vs 0 · 1 feature')
      expect(typeText(t)).toMatch(/create_competitor_feature.*a list of Prices inside/)
    })
  })

  it('kept through a merge and a change to a competitor, refused to one that lists none', () => {
    const w = listed()
    w.run([card('ct-substitute', 'A notebook')])
    w.run([{ op: 'create_list_row', args: { card: w.at('A notebook').id, name: 'Cheap' } }])
    w.run([{ op: 'merge_cards', args: { keep: w.at('Pen and paper').id, merge: [w.at('A notebook').id] } }])
    expect(w.ws().listRows!.filter((r) => r.cardId === w.at('Pen and paper').id)).toHaveLength(1)
    expect(mine(w).features).toHaveLength(1)
    expect(refusal(() => w.run([{ op: 'change_card_type', args: { card: w.at('Pen and paper').id, to: 'idea' } }])).message).toMatch(/feature/)
    w.run([{ op: 'change_card_type', args: { card: w.at('Pen and paper').id, to: 'competitor' } }])
    expect(mine(w)).toEqual({ features: ['Works anywhere'], matches: 1 })
  })

  it('no longer like one, its features and their matches go in the same step', () => {
    const w = listed()
    expect(w.run([{ op: 'update_card_type', args: { type: 'ct-substitute', role: null } }])).toHaveLength(1)
    expect(mine(w)).toEqual({ features: [], matches: 0 })
  })

  it('a type that is not like one takes none', () => {
    const w = after([{ op: 'create_card_type', args: { name: 'Deal', meaning: 'x' } }], [card('ct-deal', 'Rewe')])
    const plan = { op: 'create_competitor_feature', args: { competitor: w.at('Rewe').id, name: 'x' } }
    expect(refusal(() => w.run([plan])).message).toMatch(/not a competitor/)
  })
})

describe('the agent asked for problems', () => {
  it('is told of the types like one it left out', () => {
    const ws = loadFixture('medium-alike')
    const ask = (type: string | string[]) => JSON.stringify(query(ws, makeIds(), { kind: 'card', type } as never))
    expect(ask('problem')).toContain('2 cards of ct-headache (Headache), which are like a problem')
    expect(ask(['problem', 'ct-headache'])).not.toContain('Not in this list')
    expect(ask('feature')).not.toContain('Not in this list')
  })
})
