// A workspace's own card types (D-502): made by `create_card_type`, their cards in `cards` with `values`, laid out by
// `create_block_canvas`; validated and projected as the real write, read back through the registry, cleaned for import.
import { describe, expect, it } from 'vitest'
import { counterIds } from '../../src/ops/newId'
import { validate } from '../../src/ops/validate'
import { project } from '../../src/ops/project'
import { buildBatch } from '../../src/ops/registry'
import { OpsRefused, type OpCtx } from '../../src/ops/types'
import { findType } from '../../src/model/cardTypes'
import { cleanCardType, cleanOwnCard } from '../../src/model/clean'
import { typeIdFor, ownTypeDef } from '../../src/model/ownTypes'
import { CARD } from '../../src/model/cards'
import { kindOf } from '../../src/model/labels'
import { ALICE, fixtureWs, T } from './fixtures/ws'

const ctxOf = (): OpCtx => ({ ws: fixtureWs(), actor: ALICE, now: T + 1000, newId: counterIds('new') })

const PARTNER = { op: 'create_card_type', args: { name: 'Partner', meaning: 'A company or group that helps deliver the offering.', tone: 'gold', handle: '$partner' } }
const REVENUE = {
  op: 'create_card_type',
  args: { name: 'Revenue', meaning: 'Where money comes from, as the source states it.', tone: 'slate', fields: [{ label: 'Amount', kind: 'text' }, { label: 'Kind', kind: 'choice', options: ['sales', 'subscription', 'ads'] }] },
}

describe('own card types', () => {
  it('an id from the name, never a pack id', () => {
    expect(typeIdFor('Business partner')).toBe('ct-business-partner')
    expect(typeIdFor('Revenue & advantage')).toBe('ct-revenue-advantage')
    expect(ownTypeDef({ id: 'ct-x', name: 'X', tone: 'nope' }).tone).toBe('var(--type-chalk)')
  })

  it('made and used in one batch: the types, a plane laid out as blocks, cards of them with values', () => {
    const ctx = ctxOf()
    const plans = buildBatch(ctx, [
      PARTNER,
      REVENUE,
      {
        op: 'create_block_canvas',
        args: {
          name: 'Acme business model',
          canvas: 'main',
          bands: [
            {
              columns: [
                [{ name: 'Partners', type: 'ct-partner', cards: [{ title: 'Awin', notes: 'Affiliate network. [about](https://example.com/about)' }, { title: 'Ringier' }] }],
                [{ name: 'Customers', type: 'customer', cards: [{ title: 'Readers', tags: ['end-user'] }] }],
                [{ name: 'Empty', type: 'ct-partner' }],
              ],
            },
            { columns: [[{ name: 'Revenues', type: 'ct-revenue', cards: [{ title: 'Ads', values: { Amount: '€1bn (2025)', Kind: 'ads' } }] }]] },
          ],
        },
      },
    ])
    expect(validate(plans, ctx.ws, ctx.actor)).toEqual({ ok: true })
    const ws = project(ctx.ws, plans)
    expect(ws.cardTypes?.map((t) => t.id)).toEqual(['ct-partner', 'ct-revenue'])
    expect(findType('ct-revenue')?.fields.map((f) => f.label)).toEqual(['Amount', 'Kind'])
    const plane = ws.pieces.find((p) => p.name === 'Acme business model')!
    expect(plane.kind).toBe('plane')
    const sections = ws.labels.filter((l) => l.pieceId === plane.id && kindOf(l) === 'section')
    expect(sections.map((s) => s.text)).toEqual(['Partners', 'Customers', 'Empty', 'Revenues'])
    const cards = ws.cards.filter((c) => c.pieceId === plane.id)
    expect(cards.map((c) => [c.type, c.title])).toEqual([
      ['customer', 'Readers'],
      ['ct-partner', 'Awin'],
      ['ct-partner', 'Ringier'],
      ['ct-revenue', 'Ads'],
    ])
    expect(cards.find((c) => c.title === 'Ads')?.values).toEqual({ amount: '€1bn (2025)', kind: 'ads' })
    expect(cards.find((c) => c.title === 'Awin')?.notes).toContain('https://example.com/about')
    // Every card inside its block, none on another.
    for (const c of cards) {
      const s = sections.filter((x) => c.x >= x.x && c.y >= x.y && c.x + CARD.w <= x.x + (x.w ?? 0) && c.y + CARD.h <= x.y + (x.h ?? 0))
      expect(s.length, c.title).toBe(1)
    }
    for (const a of cards) for (const b of cards) if (a !== b) expect(a.x === b.x && a.y === b.y).toBe(false)
  })

  it("refuses a duplicate type, a field the type hasn't, and a choice it doesn't offer", () => {
    const ctx = ctxOf()
    const refusal = (steps: Parameters<typeof buildBatch>[1]) => {
      try {
        buildBatch(ctx, steps)
      } catch (e) {
        expect(e).toBeInstanceOf(OpsRefused)
        return (e as OpsRefused).errors[0]
      }
      throw new Error('not refused')
    }
    expect(refusal([{ op: 'create_card_type', args: { name: 'Customer', meaning: 'x' } }]).fix).toMatch(/customer/)
    const plane = ctx.ws.pieces.find((p) => p.kind === 'plane')!.id
    expect(refusal([REVENUE, { op: 'create_card', args: { type: 'ct-revenue', plane, title: 'x', values: { Colour: 'red' } } }]).fix).toMatch(/Amount, Kind/)
    expect(refusal([REVENUE, { op: 'create_card', args: { type: 'ct-revenue', plane, title: 'x', values: { Kind: 'gifts' } } }]).fix).toMatch(/sales/)
  })

  it('a value changed, then cleared: merged with the ones there, the map gone with the last', () => {
    const ctx = ctxOf()
    const plane = ctx.ws.pieces.find((p) => p.kind === 'plane')!.id
    const made = buildBatch(ctx, [REVENUE, { op: 'create_card', args: { type: 'ct-revenue', plane, title: 'Ads', values: { Amount: '€1bn', Kind: 'ads' }, handle: '$c' } }])
    let ws = project(ctx.ws, made)
    const id = made[1].ids.$c
    const at = (w: typeof ws) => ({ ...ctx, ws: w })
    ws = project(ws, buildBatch(at(ws), [{ op: 'update_card', args: { card: id, values: { Amount: '€2bn' } } }]))
    expect(ws.cards.find((c) => c.id === id)?.values).toEqual({ amount: '€2bn', kind: 'ads' })
    ws = project(ws, buildBatch(at(ws), [{ op: 'update_card', args: { card: id, values: { Amount: '', Kind: '' } } }]))
    expect(ws.cards.find((c) => c.id === id)?.values).toBeUndefined()
  })

  it('cleans a type and a card for import, keeping only what the rules take', () => {
    expect(cleanCardType({ id: 'customer', name: 'x', tone: 'gold' }, 1)).toBeNull()
    expect(cleanCardType({ id: 'ct-a', name: 'A', tone: 'gold', extra: 1, fields: [{ key: 'k', label: 'K', kind: 'weird' }] }, 1)).toEqual({ name: 'A', tone: 'gold', fields: [{ key: 'k', label: 'K', kind: 'text' }], createdAt: 1 })
    expect(cleanOwnCard({ type: 'ct-a', title: 't', x: 0, y: 0, values: { k: 'v', bad: {} }, junk: 1 }, 1)).toEqual({ type: 'ct-a', title: 't', x: 0, y: 0, values: { k: 'v' }, createdAt: 1, updatedAt: 1 })
  })
})
