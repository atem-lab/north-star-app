// Several values and an address as fields of any made type (D-538, founder-bundle.md §8 step 1.1): what the ops take and
// refuse, what the cleaner keeps, how a card says them, and a plane's filter by several values.
import { afterAll, describe, expect, it } from 'vitest'
import { counterIds } from '../../src/ops/newId'
import { validate } from '../../src/ops/validate'
import { project } from '../../src/ops/project'
import { buildBatch } from '../../src/ops/registry'
import { DELETE, OpsRefused, type OpCtx } from '../../src/ops/types'
import { ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { showOwnTypes } from '../../src/model/cardTypes'
import { cleanCardType, cleanOwnCard } from '../../src/model/clean'
import { webAddress, valueText } from '../../src/model/values'
import { ownList, ownValue } from '../../src/model/cardFields'
import { choicesOn, keep, START } from '../../src/model/planeFilter'
import type { Card } from '../../src/model/cards'
import { ALICE, ID, fixtureWs, T } from './fixtures/ws'

type Ws = OpCtx['ws']
const at = (ws: Ws): OpCtx => ({ ws, actor: ALICE, now: T + 1000, newId: counterIds('new') })
const run = (ws: Ws, ops: { op: string; args: Record<string, unknown> }[]) => {
  const plans = buildBatch(at(ws), ops)
  expect(validate(plans, ws, ALICE)).toEqual({ ok: true })
  return { plans, ws: project(ws, plans) }
}
const refusal = (ws: Ws, ops: { op: string; args: Record<string, unknown> }[]) => {
  try {
    buildBatch(at(ws), ops)
  } catch (e) {
    expect(e).toBeInstanceOf(OpsRefused)
    return (e as OpsRefused).errors[0].message
  }
  throw new Error('not refused')
}

const LEAD = {
  op: 'create_card_type',
  args: {
    name: 'Lead',
    meaning: 'Someone who might buy.',
    fields: [
      { label: 'Channels', kind: 'choices', options: ['email', 'phone', 'events'] },
      { label: 'Markets', kind: 'choices' },
      { label: 'Site', kind: 'link' },
    ],
  },
}
function withLead(values: Record<string, unknown>) {
  const { ws, plans } = run(fixtureWs(), [LEAD, { op: 'create_card', args: { type: 'ct-lead', plane: ID.planeA, title: 'Acme', values, handle: '$c' } }])
  return { ws, card: plans[1].ids.$c as string }
}
const valuesOf = (ws: Ws, id: string) => ws.cards.find((c) => c.id === id)?.values ?? {}

describe('the ops', () => {
  it('a type keeps its given values for several, none for words typed freely', () => {
    const { ws } = run(fixtureWs(), [LEAD])
    const t = ws.cardTypes!.find((x) => x.id === 'ct-lead')!
    expect(t.fields!.map((f) => [f.key, f.kind, f.options])).toEqual([
      ['channels', 'choices', ['email', 'phone', 'events']],
      ['markets', 'choices', undefined],
      ['site', 'link', undefined],
    ])
  })

  it('several as a list or between commas, each once, spelt as the type spells it', () => {
    const { ws, card } = withLead({ Channels: ['Email', 'events', 'email'], Markets: 'Germany, US , germany', Site: 'acme.com' })
    expect(valuesOf(ws, card)).toEqual({ channels: ['email', 'events'], markets: ['Germany', 'US'], site: 'https://acme.com/' })
  })

  it('a value the type has not, and an address that is not one, refused with why', () => {
    const { ws } = run(fixtureWs(), [LEAD])
    const make = (values: Record<string, unknown>) => refusal(ws, [{ op: 'create_card', args: { type: 'ct-lead', plane: ID.planeA, title: 'x', values } }])
    expect(make({ Channels: ['fax'] })).toMatch(/"fax" isn't one of Lead's Channels/)
    expect(make({ Site: 'javascript:alert(1)' })).toMatch(/isn't a web address/)
    expect(make({ Site: 'not an address' })).toMatch(/isn't a web address/)
  })

  it('an empty list clears it', () => {
    const { ws, card } = withLead({ Channels: ['email'] })
    const { plans } = run(ws, [{ op: 'update_card', args: { card, values: { Channels: [] } } }])
    expect(plans[0].writes[0].patch).toMatchObject({ 'values.channels': DELETE })
  })

  it('a given value renamed or taken away follows on every card, word by word', () => {
    const { ws, card } = withLead({ Channels: ['email', 'events'] })
    const renamed = run(ws, [{ op: 'update_card_type', args: { type: 'ct-lead', choices: [{ key: 'channels', rename: [{ from: 'email', to: 'mail' }] }] } }]).ws
    expect(valuesOf(renamed, card).channels).toEqual(['mail', 'events'])
    const dropped = run(renamed, [{ op: 'update_card_type', args: { type: 'ct-lead', choices: [{ key: 'channels', drop: ['events'] }] } }]).ws
    expect(valuesOf(dropped, card).channels).toEqual(['mail'])
  })

  it('words typed freely have no values to change; several never turns; an address turns into text', () => {
    const { ws, card } = withLead({ Site: 'acme.com' })
    expect(refusal(ws, [{ op: 'update_card_type', args: { type: 'ct-lead', choices: [{ key: 'markets', add: ['x'] }] } }])).toMatch(/has no values to pick from/)
    expect(refusal(ws, [{ op: 'update_card_type', args: { type: 'ct-lead', turn: [{ key: 'channels', kind: 'text' }] } }])).toBeTruthy()
    const after = run(ws, [{ op: 'update_card_type', args: { type: 'ct-lead', turn: [{ key: 'site', kind: 'text' }] } }]).ws
    expect(valuesOf(after, card).site).toBe('https://acme.com/')
  })

  it("a list's row holds one value a field, so never several", () => {
    expect(refusal(fixtureWs(), [{ ...LEAD, args: { ...LEAD.args, list: { one: 'contact', fields: [{ label: 'Tags', kind: 'choices' }] } } }])).toMatch(/one value a field/)
    const { ws } = run(fixtureWs(), [{ ...LEAD, args: { ...LEAD.args, list: { one: 'contact' } } }])
    expect(refusal(ws, [{ op: 'update_card_type', args: { type: 'ct-lead', listFields: { add: [{ label: 'Tags', kind: 'choices' }] } } }])).toMatch(/one value a field/)
  })
})

describe('the cleaner', () => {
  const doc = cleanCardType({ id: 'ct-lead', tone: 'gold', name: 'Lead', meaning: 'x', fields: [{ key: 'channels', label: 'Channels', kind: 'choices', options: ['email', 'phone'] }, { key: 'markets', label: 'Markets', kind: 'choices', options: [] }, { key: 'site', label: 'Site', kind: 'link' }] }, T)!
  const def = ownTypeDef({ id: 'ct-lead', ...doc } as CardTypeDoc)
  it('keeps given values for several, none when none are given', () => {
    expect(doc.fields).toEqual([{ key: 'channels', label: 'Channels', kind: 'choices', options: ['email', 'phone'] }, { key: 'markets', label: 'Markets', kind: 'choices' }, { key: 'site', label: 'Site', kind: 'link' }])
  })
  it('a card keeps only given values, each once, and only an http address', () => {
    const c = cleanOwnCard({ type: 'ct-lead', x: 0, y: 0, title: 'A', values: { channels: ['phone', 'fax', 'Phone'], markets: ['DE', 'DE', 7], site: 'javascript:alert(1)' } }, T, def)!
    expect(c.values).toEqual({ channels: ['phone'], markets: ['DE'] })
    expect(cleanOwnCard({ type: 'ct-lead', x: 0, y: 0, title: 'A', values: { site: 'http://acme.com/x' } }, T, def)!.values).toEqual({ site: 'http://acme.com/x' })
  })
})

describe('how a card says them', () => {
  it('several one after another; an address its site name', () => {
    expect(valueText('choices', ['email', 'events'])).toBe('email, events')
    expect(valueText('link', 'https://www.acme.com/pricing')).toBe('acme.com')
    expect([webAddress('acme.com'), webAddress('ftp://acme.com'), webAddress('localhost'), webAddress(' https://a.io ')]).toEqual(['https://acme.com/', null, null, 'https://a.io/'])
  })
})

describe("a plane's filter by several values", () => {
  const LEAD_DOC = { id: 'ct-lead', name: 'Lead', meaning: 'x', fields: [{ key: 'channels', label: 'Channels', kind: 'choices', options: ['email', 'phone', 'events'] }, { key: 'markets', label: 'Markets', kind: 'choices' }] } as unknown as CardTypeDoc
  showOwnTypes([ownTypeDef(LEAD_DOC)])
  afterAll(() => showOwnTypes([]))
  const card = (id: string, values: Card['values']) => ({ id, type: 'ct-lead', title: id, x: 0, y: 0, values }) as unknown as Card
  const CARDS = [card('a', { channels: ['email', 'events'], markets: ['DE'] }), card('b', { channels: ['phone'], markets: ['US', 'DE'] }), card('c', {})]

  it('a column for each, given values in their order, words typed freely most held first', () => {
    expect(choicesOn(CARDS).map((x) => [x.at.ref, x.values.map((v) => `${v.value} ${v.count}`)])).toEqual([
      ['ct-lead:channels', ['email 1', 'phone 1', 'events 1']],
      ['ct-lead:markets', ['DE 2', 'US 1']],
    ])
  })
  it('a card stays when any of its values is picked', () => {
    expect([...keep(CARDS, [], { ...START, choices: { 'ct-lead:channels': ['events', 'phone'] } })]).toEqual(['a', 'b'])
    expect([...keep(CARDS, [], { ...START, choices: { 'ct-lead:markets': ['US'] } })]).toEqual(['b'])
  })
  it('read whole as words, apart as a list', () => {
    expect(ownValue(CARDS[1], 'ct-lead:markets')).toBe('US, DE')
    expect(ownList(CARDS[1], 'ct-lead:markets')).toEqual(['US', 'DE'])
    expect(ownList(CARDS[2], 'ct-lead:markets')).toEqual([])
  })
})
