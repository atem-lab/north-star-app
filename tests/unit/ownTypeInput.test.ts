// What the card type ops accept (the card types fix plan's P6): ids and keys made one way (decision 2), a type's fields
// changed by steps naming each by its key (decision 5), a number field read as one number, an own card's values written
// by path, names kept as typed, crafted fields read safely, a label or a choice's value never twice.
import { describe, expect, it } from 'vitest'
import { counterIds } from '../../src/ops/newId'
import { validate } from '../../src/ops/validate'
import { project } from '../../src/ops/project'
import { buildBatch } from '../../src/ops/registry'
import { DELETE, OpsRefused, type OpCtx } from '../../src/ops/types'
import { findType } from '../../src/model/cardTypes'
import { withTypesOf } from '../../src/model/fromDocs'
import { fieldKeyFor, ownTypeDef, pluralOf, readNumber, slugOf, typeIdFor, type CardTypeDoc } from '../../src/model/ownTypes'
import { OWN_TYPE_ID_MAX, TITLE_MAX } from '../../src/model/limits'
import { ALICE, ID, fixtureWs, T } from './fixtures/ws'

const ctxOf = (): OpCtx => ({ ws: fixtureWs(), actor: ALICE, now: T + 1000, newId: counterIds('new') })
type Ws = OpCtx['ws']
const at = (ws: Ws): OpCtx => ({ ...ctxOf(), ws })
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
    return (e as OpsRefused).errors[0]
  }
  throw new Error('not refused')
}

const DEAL = {
  op: 'create_card_type',
  args: {
    name: 'Deal',
    meaning: 'A deal we work on.',
    fields: [
      { label: 'Amount', kind: 'number' },
      { label: 'Stage', kind: 'choice', options: ['talking', 'signed', 'lost'] },
      { label: 'Story', kind: 'long', show: 'panel' },
    ],
  },
}
// A workspace with Deal and one card of it holding every field.
function withDeal() {
  const ctx = ctxOf()
  const { ws, plans } = run(ctx.ws, [DEAL, { op: 'create_card', args: { type: 'ct-deal', plane: ID.planeA, title: 'Acme', values: { Amount: '1200', Stage: 'signed', Story: 's'.repeat(500) }, handle: '$c' } }])
  return { ws, card: plans[1].ids.$c }
}
const valuesOf = (ws: Ws, id: string) => ws.cards.find((c) => c.id === id)?.values ?? {}
const fieldsOf = (ws: Ws) => ws.cardTypes!.find((t) => t.id === 'ct-deal')!.fields!

describe('ids and keys (decision 2, K1, K2, K7)', () => {
  it('letters with their accents stripped, a few spelt out, nothing else', () => {
    expect(slugOf('Müşteri')).toBe('musteri')
    expect(slugOf('Café façade')).toBe('cafe-facade')
    expect(slugOf('Straße')).toBe('strasse')
    expect(slugOf('Işık')).toBe('isik')
    expect(slugOf('顧客')).toBe('')
    expect(typeIdFor('Müşteri')).toBe('ct-musteri')
  })

  it('an id taken gets -2, -3; a name with no letters left is ct-type; never past its limit', () => {
    expect(typeIdFor('顧客')).toBe('ct-type')
    expect(typeIdFor('パートナー', ['ct-type'])).toBe('ct-type-2')
    expect(typeIdFor('Partner', ['ct-partner', 'ct-partner-2'])).toBe('ct-partner-3')
    const long = typeIdFor('x'.repeat(60), [`ct-${'x'.repeat(OWN_TYPE_ID_MAX)}`])
    expect(long.length - 3).toBeLessThanOrEqual(OWN_TYPE_ID_MAX)
    expect(long.endsWith('-2')).toBe(true)
  })

  it('two types in another script are both made, each its own id', () => {
    const { ws } = run(ctxOf().ws, [
      { op: 'create_card_type', args: { name: '顧客', meaning: 'x' } },
      { op: 'create_card_type', args: { name: 'パートナー', meaning: 'y' } },
    ])
    expect(ws.cardTypes!.map((t) => t.id)).toEqual(['ct-type', 'ct-type-2'])
  })

  it('a renamed type no longer holds its name: a new one takes it, its id past the old one', () => {
    let { ws } = run(ctxOf().ws, [{ op: 'create_card_type', args: { name: 'Partner', meaning: 'x' } }])
    ws = run(ws, [{ op: 'update_card_type', args: { type: 'ct-partner', name: 'Ally' } }]).ws
    ws = run(ws, [{ op: 'create_card_type', args: { name: 'Partner', meaning: 'y' } }]).ws
    expect(ws.cardTypes!.map((t) => [t.id, t.name])).toEqual([['ct-partner', 'Ally'], ['ct-partner-2', 'Partner']])
    // A name is still taken as typed, whatever its case.
    expect(refusal(ws, [{ op: 'create_card_type', args: { name: 'ally', meaning: 'z' } }]).message).toMatch(/already/)
  })

  it('one key maker for create and update: -2 past a taken key, at most 30, `field` for no letters', () => {
    expect(fieldKeyFor('Price')).toBe('price')
    expect(fieldKeyFor('price!', ['price'])).toBe('price-2')
    expect(fieldKeyFor('価格')).toBe('field')
    expect(fieldKeyFor('ﬃ'.repeat(30)).length).toBeLessThanOrEqual(30)
    expect(fieldKeyFor('a'.repeat(40), ['a'.repeat(30)])).toBe(`${'a'.repeat(28)}-2`)
    const { ws } = run(ctxOf().ws, [{ op: 'create_card_type', args: { name: 'Item', meaning: 'x', fields: [{ label: '価格' }, { label: '通貨' }, { label: 'Price' }, { label: 'price!' }] } }])
    const made = ws.cardTypes![0].fields!.map((f) => f.key)
    expect(made).toEqual(['field', 'field-2', 'price', 'price-2'])
    const after = run(ws, [{ op: 'update_card_type', args: { type: 'ct-item', add: [{ label: 'Price ($)' }] } }]).ws
    expect(after.cardTypes![0].fields!.map((f) => f.key)).toEqual([...made, 'price-3'])
  })
})

describe('a type changed by steps (decision 5, #10, K2)', () => {
  it('only a dropped field loses its values, each by its path; the others on the card untouched', () => {
    const { ws, card } = withDeal()
    const { plans, ws: after } = run(ws, [{ op: 'update_card_type', args: { type: 'ct-deal', drop: ['amount'] } }])
    expect(plans[0].writes[1]).toMatchObject({ coll: 'cards', id: card, patch: { 'values.amount': DELETE } })
    expect(Object.keys(plans[0].writes[1].patch!).filter((k) => k.startsWith('values'))).toEqual(['values.amount'])
    expect(valuesOf(after, card)).toEqual({ stage: 'signed', story: 's'.repeat(500) })
    expect(fieldsOf(after).map((f) => f.key)).toEqual(['stage', 'story'])
  })

  it('a field added meanwhile by someone else survives a rename sent from an older look', () => {
    const { ws } = withDeal()
    const bob = run(ws, [{ op: 'update_card_type', args: { type: 'ct-deal', add: [{ label: 'Owner' }] } }]).ws
    // Alice's window still showed three fields; her rename names only Amount's key.
    const after = run(bob, [{ op: 'update_card_type', args: { type: 'ct-deal', rename: [{ key: 'amount', label: 'Sum' }] } }]).ws
    expect(fieldsOf(after).map((f) => [f.key, f.label])).toEqual([['amount', 'Sum'], ['stage', 'Stage'], ['story', 'Story'], ['owner', 'Owner']])
  })

  it("a choice's value taken away clears only the cards holding it; one added goes after", () => {
    const { ws, card } = withDeal()
    const kept = run(ws, [{ op: 'update_card_type', args: { type: 'ct-deal', choices: [{ key: 'stage', drop: ['lost'], add: ['won'] }] } }])
    expect(kept.plans[0].writes).toHaveLength(1)
    expect(fieldsOf(kept.ws).find((f) => f.key === 'stage')!.options).toEqual(['talking', 'signed', 'won'])
    const gone = run(ws, [{ op: 'update_card_type', args: { type: 'ct-deal', choices: [{ key: 'stage', drop: ['Signed'] }] } }])
    expect(gone.plans[0].writes[1].patch).toMatchObject({ 'values.stage': DELETE })
    expect(valuesOf(gone.ws, card)).toEqual({ amount: 1200, story: 's'.repeat(500) })
  })

  it('long turned into text cuts what cards hold in the same step (K6)', () => {
    const { ws, card } = withDeal()
    const { plans, ws: after } = run(ws, [{ op: 'update_card_type', args: { type: 'ct-deal', turn: [{ key: 'story', kind: 'text' }] } }])
    expect(plans).toHaveLength(1)
    expect((valuesOf(after, card).story as string).length).toBe(TITLE_MAX)
  })

  it('places and order by key; nothing changed, nothing written', () => {
    const { ws } = withDeal()
    const after = run(ws, [{ op: 'update_card_type', args: { type: 'ct-deal', place: [{ key: 'amount', show: 'panel' }, { key: 'story', show: 'face' }], order: ['story'] } }]).ws
    expect(fieldsOf(after).map((f) => [f.key, f.show])).toEqual([['story', 'face'], ['amount', 'panel'], ['stage', 'face']])
    expect(withTypesOf(after, () => findType('ct-deal'))!.face.rows).toEqual(['story', 'stage'])
    expect(buildBatch(at(after), [{ op: 'update_card_type', args: { type: 'ct-deal', order: ['story', 'amount'] } }])[0].writes).toEqual([])
  })

  it('refuses a key named twice, dropped and changed at once, one it has not, and the old whole list', () => {
    const { ws } = withDeal()
    const r = (args: Record<string, unknown>) => refusal(ws, [{ op: 'update_card_type', args: { type: 'ct-deal', ...args } }])
    expect(r({ rename: [{ key: 'amount', label: 'A' }, { key: 'amount', label: 'B' }] }).message).toMatch(/names amount twice/)
    expect(r({ drop: ['amount', 'amount'] }).message).toMatch(/twice/)
    expect(r({ drop: ['amount'], rename: [{ key: 'amount', label: 'Sum' }] }).message).toMatch(/dropped and changed/)
    expect(r({ drop: ['price'] }).message).toMatch(/no field price/)
    expect(r({ fields: [{ key: 'amount', label: 'Amount' }] }).message).toMatch(/by steps/)
    expect(r({ choices: [{ key: 'amount', add: ['x'] }] }).message).toMatch(/has no values to pick from/)
    expect(r({ choices: [{ key: 'stage', drop: ['maybe'] }] }).message).toMatch(/isn't one of/)
  })
})

describe('labels and values once (U3, K9)', () => {
  it('a label two fields would share, or a choice value given twice, refused on create and update', () => {
    const ws = ctxOf().ws
    expect(refusal(ws, [{ op: 'create_card_type', args: { name: 'A', meaning: 'x', fields: [{ label: 'Price' }, { label: ' price ' }] } }]).message).toMatch(/two fields are called/)
    expect(refusal(ws, [{ op: 'create_card_type', args: { name: 'A', meaning: 'x', fields: [{ label: 'Stage', kind: 'choice', options: ['Open', 'open'] }] } }]).message).toMatch(/twice/)
    const deal = withDeal().ws
    expect(refusal(deal, [{ op: 'update_card_type', args: { type: 'ct-deal', add: [{ label: 'amount' }] } }]).message).toMatch(/two fields are called/)
    expect(refusal(deal, [{ op: 'update_card_type', args: { type: 'ct-deal', rename: [{ key: 'story', label: 'Stage' }] } }]).message).toMatch(/two fields are called/)
    expect(refusal(deal, [{ op: 'update_card_type', args: { type: 'ct-deal', choices: [{ key: 'stage', add: ['Talking'] }] } }]).message).toMatch(/twice/)
  })

  it('create checks the face too, and says where each field shows', () => {
    const ws = ctxOf().ws
    expect(refusal(ws, [{ op: 'create_card_type', args: { name: 'A', meaning: 'x', fields: ['a', 'b', 'c'].map((label) => ({ label, show: 'face' })) } }]).message).toMatch(/at most 2/)
    const made = buildBatch(at(ws), [{ op: 'create_card_type', args: { name: 'A', meaning: 'x', fields: [{ label: 'a' }, { label: 'b' }, { label: 'c' }] } }])
    expect((made[0].writes[0].set!.fields as { show: string }[]).map((f) => f.show)).toEqual(['face', 'face', 'panel'])
  })
})

describe('a card of an own type (#6, K4, R1)', () => {
  it('a number is one number, a decimal comma allowed; anything else refused with why; empty clears', () => {
    expect([readNumber('1,5'), readNumber('1.5'), readNumber(' -3 '), readNumber('1.234,5'), readNumber('1,234.5'), readNumber('12 000'), readNumber('1,000,000'), readNumber(7)]).toEqual([1.5, 1.5, -3, 1234.5, 1234.5, 12000, 1000000, 7])
    for (const bad of ['abc', '1-2', '2024-12-01', 'n/a', '-', '.', '1,2,3.4.5', '€12', '', '1,000', '1.500']) expect(readNumber(bad)).toBeNull()
    const { ws, card } = withDeal()
    expect(valuesOf(ws, card).amount).toBe(1200)
    expect(refusal(ws, [{ op: 'update_card', args: { card, values: { Amount: 'n/a' } } }])).toMatchObject({ message: '"n/a" isn\'t a number for Amount', fix: expect.stringMatching(/empty to clear/) })
    expect(valuesOf(run(ws, [{ op: 'update_card', args: { card, values: { Amount: '1,5' } } }]).ws, card).amount).toBe(1.5)
    expect(valuesOf(run(ws, [{ op: 'update_card', args: { card, values: { Amount: '' } } }]).ws, card)).not.toHaveProperty('amount')
  })

  it("a change writes each field by its path, so two people's changes to two fields both stay", () => {
    const { ws, card } = withDeal()
    const alice = buildBatch(at(ws), [{ op: 'update_card', args: { card, values: { Amount: 99 } } }])
    const bob = buildBatch(at(ws), [{ op: 'update_card', args: { card, values: { Stage: 'lost', Story: '' } } }])
    expect(alice[0].writes[0].patch).toEqual({ 'values.amount': 99, updatedAt: T + 1000 })
    expect(bob[0].writes[0].patch).toEqual({ 'values.stage': 'lost', 'values.story': DELETE, updatedAt: T + 1000 })
    // Both built on the same look, written one after the other: each keeps the other's.
    expect(valuesOf(project(ws, [...alice, ...bob]), card)).toEqual({ amount: 99, stage: 'lost' })
    expect(valuesOf(project(ws, [...bob, ...alice]), card)).toEqual({ amount: 99, stage: 'lost' })
  })

  it('a field is never found by a label two fields share (a crafted type): its key is asked for', () => {
    const doc: CardTypeDoc = { id: 'ct-twin', name: 'Twin', tone: 'gold', fields: [{ key: 'a', label: 'Size', kind: 'text' }, { key: 'b', label: 'size', kind: 'text' }] }
    const ws = { ...ctxOf().ws, cardTypes: [doc] } as Ws
    expect(refusal(ws, [{ op: 'create_card', args: { type: 'ct-twin', plane: ID.planeA, values: { Size: 'L' } } }])).toMatchObject({ message: expect.stringMatching(/two fields called/), fix: expect.stringMatching(/a or b/) })
    const made = buildBatch(at(ws), [{ op: 'create_card', args: { type: 'ct-twin', plane: ID.planeA, values: { b: 'L' } } }])
    expect(made[0].writes[0].set!.values).toEqual({ b: 'L' })
  })

  it("the undo line says the type's word, never its id", () => {
    const { ws } = withDeal()
    expect(buildBatch(at(ws), [{ op: 'create_card', args: { type: 'ct-deal', plane: ID.planeA } }])[0].label).toBe('add a Deal')
  })
})

describe('reading a stored type (K10, K11, #3)', () => {
  it('its name as typed, a plural that reads', () => {
    expect(ownTypeDef({ id: 'ct-crm', name: 'CRM', tone: 'gold' }).name).toBe('CRM')
    expect(ownTypeDef({ id: 'ct-crm', name: 'CRM', tone: 'gold' }).placeholder).toBe('Which CRM?')
    expect([pluralOf('Business'), pluralOf('Agency'), pluralOf('Partner'), pluralOf('Day'), pluralOf('CRM'), pluralOf('Key KPI'), pluralOf('Box')]).toEqual(['Businesses', 'Agencies', 'Partners', 'Days', 'CRMs', 'Key KPIs', 'Boxes'])
    expect(ownTypeDef({ id: 'ct-b', name: 'Business', tone: 'gold', plural: 'Firms' }).plural).toBe('Firms')
  })

  it('fields only from a list; labels and options cut to one line; bad keys and repeats left out', () => {
    const crafted = (fields: unknown) => ownTypeDef({ id: 'ct-x', name: 'X', tone: 'gold', fields: fields as CardTypeDoc['fields'] })
    expect(crafted('a,b').fields).toEqual([])
    expect(crafted({ 0: { key: 'k', label: 'K', kind: 'text' } }).fields).toEqual([])
    expect(crafted({ 0: { key: 'k', label: 'K', kind: 'text' } }).face.rows).toEqual([])
    const d = crafted([
      { key: 'k', label: `L\n${'L'.repeat(5000)}`, kind: 'choice', options: 'a,b' },
      { key: 'c', label: 'C', kind: 'choice', options: ['x', 'X', 7, `y\n${'y'.repeat(99)}`] },
      { key: 'a.b', label: 'Dotted', kind: 'text' },
      { key: 'k', label: 'Again', kind: 'text' },
      null,
    ])
    expect(d.fields.map((f) => f.key)).toEqual(['k', 'c'])
    expect(d.fields[0].label.length).toBeLessThanOrEqual(30)
    expect(d.fields[0].label).not.toMatch(/\n/)
    expect(d.fields[0].options).toEqual([])
    expect(d.fields[1].options!.map((o) => o.length <= 40 && !o.includes('\n'))).toEqual([true, true])
    expect(d.fields[1].options![0]).toBe('x')
  })
})
