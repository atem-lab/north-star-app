// A workspace's own type given a plan (priority, impact, effort) or made one others are for (D-523): what its cards
// hold, what decks, the suggested order, the FOR filter and a drawn link make of them, and what switching either off takes.
import { afterEach, describe, expect, it } from 'vitest'
import { fieldsSaid, linksLacking, typeText } from '../../src/agent/read/ownTypes'
import { ownFields } from '../../src/model/cardFields'
import { factsOf, suggestedOrder } from '../../src/model/cardFacts'
import { findType, forgetOwnTypes, linkKindFor, panelOf, plannedTypes, showOwnTypes, typeDef } from '../../src/model/cardTypes'
import { cleanCardType } from '../../src/model/clean'
import { boxPatch, columnsOf, heldCards, placeOf, prioritiesSetup, typesOfField } from '../../src/model/kanbanCards'
import { OWN_TYPE_FIELDS_MAX } from '../../src/model/limits'
import { ownTypeDef, PLAN_KEYS, type CardTypeDoc } from '../../src/model/ownTypes'
import { withTypesOf } from '../../src/model/fromDocs'
import { buildBatch } from '../../src/ops/registry'
import { counterIds } from '../../src/ops/newId'
import { project } from '../../src/ops/project'
import { OpsRefused, type OpCtx } from '../../src/ops/types'
import { validate } from '../../src/ops/validate'
import { ALICE, fixtureDocs, ID, T, wsFrom } from './fixtures/ws'

const ctxOf = (): OpCtx => ({ ws: wsFrom(fixtureDocs()), actor: ALICE, now: T + 1000, newId: counterIds('new') })
type Steps = Parameters<typeof buildBatch>[1]
// Steps run one batch after another, each checked as the app checks it.
function after(...batches: Steps[]) {
  const ctx = ctxOf()
  let ws = ctx.ws
  const run = (steps: Steps) => {
    const plans = buildBatch({ ...ctx, ws }, steps)
    expect(validate(plans, ws, ctx.actor)).toEqual({ ok: true })
    ws = project(ws, plans)
    return plans
  }
  for (const b of batches) run(b)
  return { run, ws: () => ws }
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
const PROJECT = { op: 'create_card_type', args: { name: 'Project', meaning: 'work', plan: true, fields: [{ label: 'Owner' }] } }
const SEGMENT = { op: 'create_card_type', args: { name: 'Segment', meaning: 'who', role: 'who' } }
const card = (type: string, title: string, fields?: Record<string, unknown>) => ({ op: 'create_card', args: { type, plane: ID.planeA, title, ...(fields ? { fields } : {}) } })
const titled = (ws: OpCtx['ws'], t: string) => ws.cards.find((c) => c.title === t)!

afterEach(() => forgetOwnTypes())

describe('a type with a plan', () => {
  it('its cards hold priority, impact and effort as a feature does, kept in values', () => {
    const w = after([PROJECT], [card('ct-project', 'New oven', { impact: 'high', effort: 's', priority: 'P1', Owner: 'Ana' })])
    const c = titled(w.ws(), 'New oven')
    expect([c.priority, c.impact, c.effort]).toEqual(['P1', 'high', 'S'])
    expect(c.values).toEqual({ priority: 'P1', impact: 'high', effort: 'S', owner: 'Ana' })
    const plan = w.run([{ op: 'update_card', args: { card: c.id, fields: { impact: 'low', effort: null } } }])
    expect(plan[0].writes[0].patch).toMatchObject({ 'values.impact': 'low' })
    expect([titled(w.ws(), 'New oven').impact, titled(w.ws(), 'New oven').effort]).toEqual(['low', undefined])
    expect(refusal(() => w.run([{ op: 'update_card', args: { card: c.id, fields: { impact: 'huge' } } }])).fix).toMatch(/low, medium, high/)
  })

  it('a deck by effort and impact takes them, and a drop writes their values', () => {
    const w = after([PROJECT], [card('ct-project', 'New oven', { impact: 'high', effort: 'S' })])
    withTypesOf(w.ws(), () => {
      expect(typesOfField('impact')).toContain('ct-project')
      expect(typesOfField('status')).not.toContain('ct-project')
      const deck = { kind: 'kanban', kanban: prioritiesSetup() } as unknown as Parameters<typeof heldCards>[0]
      const held = heldCards(deck, w.ws().cards)
      const c = held.find((x) => x.title === 'New oven')!
      expect(c).toBeTruthy()
      expect([placeOf(c, 'effort', columnsOf('effort', held)), placeOf(c, 'impact', columnsOf('impact', held))]).toEqual(['S', 'high'])
      expect(boxPatch(c, 'effort', 'L', 'impact', 'low')).toEqual({ values: { effort: 'L', impact: 'low' } })
      expect(suggestedOrder(held, w.ws().cards, w.ws().edges).map((r) => r.card.title)).toContain('New oven')
      // Offered once, as every card's, not again as the type's own.
      expect(ownFields(true).map((f) => f.ref)).toEqual([])
    })
  })

  it('a duplicate keeps its plan', () => {
    const w = after([PROJECT], [card('ct-project', 'New oven', { impact: 'high' })])
    w.run([{ op: 'duplicate', args: { ids: [titled(w.ws(), 'New oven').id], to: ID.planeA } }])
    expect(w.ws().cards.filter((c) => c.title === 'New oven').map((c) => c.impact)).toEqual(['high', 'high'])
  })

  it('switched off, what its cards held of it goes in the same step; its own fields stay', () => {
    const w = after([PROJECT], [card('ct-project', 'New oven', { impact: 'high', Owner: 'Ana' })])
    const plans = w.run([{ op: 'update_card_type', args: { type: 'ct-project', plan: false } }])
    expect(plans).toHaveLength(1)
    expect(titled(w.ws(), 'New oven').values).toEqual({ owner: 'Ana' })
    expect(titled(w.ws(), 'New oven').impact).toBeUndefined()
    expect(w.ws().cardTypes![0].fields!.map((f) => f.key)).toEqual(['owner'])
  })

  it("isn't given where a field has one of its names, or there is no room", () => {
    const named = after([{ op: 'create_card_type', args: { name: 'Bet', meaning: 'x', fields: [{ label: 'Impact', kind: 'number' }] } }] as never)
    expect(refusal(() => named.run([{ op: 'update_card_type', args: { type: 'ct-bet', plan: true } }])).message).toMatch(/Impact/)
    const w = after([PROJECT])
    expect(refusal(() => w.run([{ op: 'update_card_type', args: { type: 'ct-project', add: [{ label: 'Effort' }] } }])).message).toMatch(/Effort/)
    const many = Array.from({ length: OWN_TYPE_FIELDS_MAX }, (_, i) => ({ label: `F${i}` }))
    const full = after([{ op: 'create_card_type', args: { name: 'Full', meaning: 'x', fields: many.map((f) => ({ ...f, show: 'panel' })) } }])
    expect(refusal(() => full.run([{ op: 'update_card_type', args: { type: 'ct-full', plan: true } }])).message).toMatch(/at most 21/)
  })

  it('a crafted or imported one never has two fields under one key', () => {
    const doc = { id: 'ct-x', name: 'X', tone: 'gold', plan: true, role: 'build', fields: [{ key: 'impact', label: 'Impact', kind: 'text' }, { key: 'a', label: 'A', kind: 'text' }] } as CardTypeDoc
    expect(ownTypeDef(doc).fields.map((f) => f.key)).toEqual(['a', ...PLAN_KEYS])
    expect(ownTypeDef(doc).role).toBeUndefined()
    const clean = cleanCardType(doc, 1)!
    expect(clean.plan).toBe(true)
    expect(clean.role).toBeUndefined()
    expect(new Set([...clean.fields!.map((f) => f.key), ...PLAN_KEYS]).size).toBe(clean.fields!.length + PLAN_KEYS.length)
  })

  it('the same card doc reads again once its type is planned', () => {
    const w = after([{ op: 'create_card_type', args: { name: 'Task force', meaning: 'x' } }], [card('ct-task-force', 'Ovens')])
    expect(withTypesOf(w.ws(), () => plannedTypes().map((t) => t.id))).not.toContain('ct-task-force')
    w.run([{ op: 'update_card_type', args: { type: 'ct-task-force', plan: true } }])
    w.run([{ op: 'update_card', args: { card: titled(w.ws(), 'Ovens').id, fields: { priority: 'P2' } } }])
    expect(titled(w.ws(), 'Ovens').priority).toBe('P2')
  })
})

describe('a type others are for', () => {
  it('a link drawn to one of it is `for`, and its panels say so', () => {
    const w = after([SEGMENT, PROJECT])
    withTypesOf(w.ws(), () => {
      expect(linkKindFor('idea', 'ct-segment' as never)).toBe('for')
      expect(linkKindFor('ct-project' as never, 'ct-segment' as never)).toBe('for')
      expect(linkKindFor('customer', 'ct-segment' as never)).toBe('relates')
      const says = (t: string) => panelOf(typeDef(t)).flatMap((p) => (typeof p === 'object' && 'links' in p ? [`${p.links}: ${p.add.label}`] : []))
      expect(says('ct-segment').some((s) => s.startsWith('tagged for them'))).toBe(true)
      expect(says('feature')).toContain('for: segment')
      expect(says('ct-project')).toContain('for: segment')
      expect(findType('ct-segment')?.role).toBe('who')
    })
  })

  it('cards tagged for it say its name, and it how many', () => {
    const w = after([SEGMENT], [card('ct-segment', 'Night shift'), card('idea', 'Late menu')])
    w.run([{ op: 'link', args: { from: titled(w.ws(), 'Late menu').id, to: titled(w.ws(), 'Night shift').id } }])
    expect(w.ws().edges.at(-1)!.kind).toBe('for')
    withTypesOf(w.ws(), () => {
      const facts = factsOf(w.ws().cards, { evidence: [], competitorFeatures: [], edges: w.ws().edges })
      expect(facts.get(titled(w.ws(), 'Night shift').id)?.meta).toBe('1 tagged for them')
      expect(facts.get(titled(w.ws(), 'Late menu').id)?.meta).toContain('Night shift')
    })
  })

  it('switched off, the links stay', () => {
    const w = after([SEGMENT], [card('ct-segment', 'Night shift'), card('idea', 'Late menu')])
    w.run([{ op: 'link', args: { from: titled(w.ws(), 'Late menu').id, to: titled(w.ws(), 'Night shift').id } }])
    const n = w.ws().edges.length
    w.run([{ op: 'update_card_type', args: { type: 'ct-segment', role: null } }])
    expect(w.ws().edges).toHaveLength(n)
    expect(w.ws().cardTypes![0].role).toBeUndefined()
  })

  it('only a customer, a problem, a competitor or an idea can be given', () => {
    expect(refusal(() => after([{ op: 'create_card_type', args: { name: 'Part', meaning: 'x', role: 'build' } }])).message).toMatch(/build/)
  })
})

describe('what the agent reads of them', () => {
  it('a type says its plan as one thing, a card its values once', () => {
    const t = ownTypeDef({ id: 'ct-project', name: 'Project', tone: 'gold', plan: true, fields: [{ key: 'owner', label: 'Owner', kind: 'text', show: 'face' }], createdAt: 1 } as CardTypeDoc)
    showOwnTypes([t])
    expect(typeText(t)).toContain('planned: priority P1|P2|P3')
    expect(typeText(t).match(/priority/g)).toHaveLength(1)
    const c = { id: 'c', type: 'ct-project', title: 'x', x: 0, y: 0, pieceId: 'p', values: { owner: 'Ana', impact: 'high' } } as never
    expect(fieldsSaid(c, new Map([[t.id, t]]), { all: true }).join()).not.toContain('impact')
  })

  it('a problem for an own `who` lacks no customer', () => {
    const seg = ownTypeDef({ id: 'ct-segment', name: 'Segment', tone: 'gold', role: 'who', createdAt: 1 } as CardTypeDoc)
    showOwnTypes([seg])
    const at = (id: string, type: string) => ({ id, type, title: id, x: 0, y: 0, pieceId: 'p' }) as never
    const cards = new Map<string, never>([['p1', at('p1', 'problem')], ['s1', at('s1', 'ct-segment')]])
    const link = { id: 'e', fromId: 'p1', fromType: 'problem', toId: 's1', toType: 'ct-segment', kind: 'for' }
    const lacks = (links: (typeof link)[]) => linksLacking(cards.get('p1')!, links, cards, new Map([[seg.id, seg]])).map((r) => r.to)
    expect(lacks([])).toContain('customer')
    expect(lacks([link])).not.toContain('customer')
  })
})

// D-538 phase 4 (the user, 2026-12-30): a type's plan chooses its fields, as Test an idea's package is rated by impact
// and effort alone.
describe('a plan of some of its fields', () => {
  const ROUND = { op: 'create_card_type', args: { name: 'Round', meaning: 'a bet', plan: ['impact', 'effort'] } }
  it('keeps only those, on the type, its face, its panel and its cards', () => {
    const w = after([ROUND], [card('ct-round', 'Spring', { impact: 'high', effort: 'M' })])
    const doc = w.ws().cardTypes!.find((t) => t.id === 'ct-round')!
    expect(doc.plan).toEqual(['impact', 'effort'])
    const def = ownTypeDef(doc)
    expect(def.fields.filter((f) => f.given).map((f) => f.key)).toEqual(['impact', 'effort'])
    expect(def.face).toMatchObject({ foot: ['impact', 'effort'] })
    expect(def.face.head).toBeUndefined()
    expect(def.panel).toContainEqual({ section: 'plan', fields: ['impact', 'effort'] })
    expect(titled(w.ws(), 'Spring').values).toEqual({ impact: 'high', effort: 'M' })
    expect(typeText(def)).toContain('planned: impact low|medium|high, effort S|M|L')
    expect(typeText(def)).not.toContain('priority')
  })
  it('all three stored as yes; one taken off goes from every card', () => {
    const w = after([PROJECT], [card('ct-project', 'Oven', { impact: 'high', effort: 'S', priority: 'P2' })])
    expect(w.ws().cardTypes!.find((t) => t.id === 'ct-project')!.plan).toBe(true)
    w.run([{ op: 'update_card_type', args: { type: 'ct-project', plan: ['impact', 'effort'] } }])
    expect(w.ws().cardTypes!.find((t) => t.id === 'ct-project')!.plan).toEqual(['impact', 'effort'])
    expect(titled(w.ws(), 'Oven').values).toEqual({ impact: 'high', effort: 'S' })
    w.run([{ op: 'update_card_type', args: { type: 'ct-project', plan: ['effort', 'priority', 'impact'] } }])
    expect(w.ws().cardTypes!.find((t) => t.id === 'ct-project')!.plan).toBe(true)
  })
  it('refuses a plan of fields it has not, and the cleaner keeps only the three', () => {
    expect(refusal(() => after([{ op: 'create_card_type', args: { name: 'X', meaning: 'x', plan: ['size'] } }])).fix).toMatch(/priority, impact, effort/)
    expect(cleanCardType({ id: 'ct-r', name: 'R', tone: 'gold', plan: ['effort', 'size', 'impact'] }, T)?.plan).toEqual(['impact', 'effort'])
    expect(cleanCardType({ id: 'ct-r', name: 'R', tone: 'gold', plan: [] }, T)?.plan).toBeUndefined()
  })
})
