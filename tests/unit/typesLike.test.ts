// What a made type is like (D-525, docs/specs/card-types.md §9 phase 11). First, what must not move: the six's links,
// panels, card lines and starting points, as they were the day before the phase.
import { afterEach, describe, expect, it } from 'vitest'
import { typeText } from '../../src/agent/read/ownTypes'
import { factsOf } from '../../src/model/cardFacts'
import { ALL_TYPES } from '../../src/model/cards'
import { forgetOwnTypes, linkKindFor, panelOf, typeDef } from '../../src/model/cardTypes'
import { withTypesOf } from '../../src/model/fromDocs'
import { boxPatch, KANBAN_TEMPLATES, placeOf, columnsOf, typesOfField } from '../../src/model/kanbanCards'
import { TEMPLATES as MATRICES } from '../../src/model/matrix'
import { TEMPLATES as TABLES } from '../../src/model/table'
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
