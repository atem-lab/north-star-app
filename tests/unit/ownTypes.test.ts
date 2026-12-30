// A workspace's own card types (D-502): made by `create_card_type`, their cards in `cards` with `values`, laid out by
// `create_block_canvas`; validated and projected as the real write, read back through the registry, cleaned for import.
import { describe, expect, it } from 'vitest'
import { counterIds } from '../../src/ops/newId'
import { validate } from '../../src/ops/validate'
import { project } from '../../src/ops/project'
import { buildBatch } from '../../src/ops/registry'
import { OpsRefused, type OpCtx } from '../../src/ops/types'
import { addableTypes, findType, forgetOwnTypes, showOwnTypes } from '../../src/model/cardTypes'
import { ownTypesFrom, withTypesOf, type RawDoc } from '../../src/model/fromDocs'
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
    expect(withTypesOf(ws, () => findType('ct-revenue'))?.fields.map((f) => f.label)).toEqual(['Amount', 'Kind'])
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
    // Each cleared by its path: the map stays, empty.
    expect(ws.cards.find((c) => c.id === id)?.values ?? {}).toEqual({})
  })

  it('update_card_type: renamed, recoloured, a field renamed, added and moved to the face; its cards follow at once', () => {
    const ctx = ctxOf()
    let ws = project(ctx.ws, buildBatch(ctx, [REVENUE]))
    const at = (w: typeof ws) => ({ ...ctx, ws: w })
    const plans = buildBatch(at(ws), [
      {
        op: 'update_card_type',
        args: {
          type: 'ct-revenue',
          name: 'Income',
          tone: 'lime',
          choices: [{ key: 'kind', add: ['fees'] }],
          rename: [{ key: 'amount', label: 'Sum' }],
          place: [{ key: 'amount', show: 'panel' }],
          order: ['kind', 'amount'],
          add: [{ label: 'Year', kind: 'number', show: 'face' }],
        },
      },
    ])
    expect(validate(plans, ws, ctx.actor)).toEqual({ ok: true })
    expect(plans[0].writes).toHaveLength(1)
    expect(plans[0].writes[0].patch).toMatchObject({ name: 'Income', tone: 'lime' })
    ws = project(ws, plans)
    const t = withTypesOf(ws, () => findType('ct-revenue'))!
    expect(t.name).toBe('Income')
    expect(t.fields.map((f) => [f.key, f.label, f.kind])).toEqual([['kind', 'Kind', 'choice'], ['amount', 'Sum', 'text'], ['year', 'Year', 'number']])
    expect(t.face.rows).toEqual(['kind', 'year'])
    // Nothing changed: nothing written.
    expect(buildBatch(at(ws), [{ op: 'update_card_type', args: { type: 'ct-revenue', name: 'Income' } }])[0].writes).toEqual([])
  })

  it('a sign (step 3.1): from the set, a star when none; changed by update_card_type, refused outside the set', () => {
    const ctx = ctxOf()
    const made = buildBatch(ctx, [{ op: 'create_card_type', args: { ...REVENUE.args, icon: 'coin' } }])
    expect(made[0].writes[0].set).toMatchObject({ icon: 'coin' })
    expect(buildBatch(ctxOf(), [PARTNER])[0].writes[0].set).not.toHaveProperty('icon')
    const ws = project(ctx.ws, made)
    expect(withTypesOf(ws, () => findType('ct-revenue'))!.icon).toBe('coin')
    const at = { ...ctx, ws }
    expect(buildBatch(at, [{ op: 'update_card_type', args: { type: 'ct-revenue', icon: 'chart' } }])[0].writes[0].patch).toMatchObject({ icon: 'chart' })
    expect(() => buildBatch(at, [{ op: 'update_card_type', args: { type: 'ct-revenue', icon: 'rocket' } }])).toThrow(/isn't one of the signs/)
    expect(ownTypeDef({ id: 'ct-x', name: 'X', tone: 'gold' }).icon).toBe('star')
  })

  it("the `+`'s types (step 3.1): the pack's five, then the workspace's own as stored, never one only previewed", () => {
    const ctx = ctxOf()
    const ws = project(ctx.ws, buildBatch(ctx, [REVENUE]))
    // Only previewed (built, never shown): not offered.
    buildBatch({ ...ctx, ws }, [PARTNER])
    expect(addableTypes().map((t) => t.id)).toEqual(['customer', 'problem', 'competitor', 'idea', 'feature'])
    showOwnTypes(ownTypesFrom((ws.cardTypes ?? []) as unknown as RawDoc[]))
    expect(addableTypes().map((t) => t.id)).toEqual(['customer', 'problem', 'competitor', 'idea', 'feature', 'ct-revenue'])
    forgetOwnTypes()
    expect(addableTypes().map((t) => t.id)).toEqual(['customer', 'problem', 'competitor', 'idea', 'feature'])
  })

  it("update_card_type refuses a kind's unsafe turn, a third on the face, the pack's six, a taken name", () => {
    const ctx = ctxOf()
    const ws = project(ctx.ws, buildBatch(ctx, [REVENUE]))
    const refusal = (args: Record<string, unknown>) => {
      try {
        buildBatch({ ...ctx, ws }, [{ op: 'update_card_type', args }])
      } catch (e) {
        expect(e).toBeInstanceOf(OpsRefused)
        return (e as OpsRefused).errors[0]
      }
      throw new Error('not refused')
    }
    expect(refusal({ type: 'ct-revenue', turn: [{ key: 'amount', kind: 'number' }] }).fix).toMatch(/long; else make a new field/)
    expect(refusal({ type: 'ct-revenue', add: [{ label: 'Year', show: 'face' }] }).message).toMatch(/at most 2/)
    // Test an idea's six change only their words and look for now (D-538 phase 4 step 4.3b).
    expect(refusal({ type: 'customer', tested: false }).message).toMatch(/only its words and look/)
    expect(refusal({ type: 'ct-revenue', name: 'Customer' }).message).toMatch(/already/)
  })

  it('taking things away (step 3.4): a field deleted and a choice\'s value dropped clear them off every card in the same step; a safe turn keeps the values', () => {
    const ctx = ctxOf()
    const plane = ctx.ws.pieces.find((p) => p.kind === 'plane')!.id
    const made = buildBatch(ctx, [
      REVENUE,
      { op: 'create_card', args: { type: 'ct-revenue', plane, title: 'Ads', values: { Amount: '€1bn', Kind: 'ads' }, handle: '$a' } },
      { op: 'create_card', args: { type: 'ct-revenue', plane, title: 'Shop', values: { Kind: 'sales' }, handle: '$b' } },
    ])
    let ws = project(ctx.ws, made)
    const [a, b] = [made[1].ids.$a, made[2].ids.$b]
    // Amount deleted, `ads` dropped from Kind: Ads loses both (its map goes), Shop keeps sales.
    const plans = buildBatch({ ...ctx, ws }, [{ op: 'update_card_type', args: { type: 'ct-revenue', drop: ['amount'], choices: [{ key: 'kind', drop: ['ads'] }] } }])
    expect(validate(plans, ws, ctx.actor)).toEqual({ ok: true })
    expect(plans[0].writes.map((w) => w.id)).toEqual(['ct-revenue', a])
    expect(plans[0].label).toMatch(/values off 1 card\b/)
    ws = project(ws, plans)
    expect(ws.cards.find((c) => c.id === a)?.values ?? {}).toEqual({})
    expect(ws.cards.find((c) => c.id === b)?.values).toEqual({ kind: 'sales' })
    // Kind turned into text: no card changes, the value reads as before.
    const turned = buildBatch({ ...ctx, ws }, [{ op: 'update_card_type', args: { type: 'ct-revenue', turn: [{ key: 'kind', kind: 'text' }] } }])
    expect(turned[0].writes).toHaveLength(1)
    ws = project(ws, turned)
    expect(withTypesOf(ws, () => findType('ct-revenue'))?.fields).toEqual([{ key: 'kind', label: 'Kind', kind: 'text' }])
    expect(ws.cardTypes?.[0].fields).toEqual([{ key: 'kind', label: 'Kind', kind: 'text', show: 'face' }])
    expect(ws.cards.find((c) => c.id === b)?.values).toEqual({ kind: 'sales' })
  })

  it("a choice's value written anew is renamed in place, and the cards holding it follow (nothing lost)", () => {
    const ctx = ctxOf()
    const plane = ctx.ws.pieces.find((p) => p.kind === 'plane')!.id
    const made = buildBatch(ctx, [REVENUE, { op: 'create_card', args: { type: 'ct-revenue', plane, title: 'Ads', values: { Kind: 'ads' }, handle: '$a' } }])
    let ws = project(ctx.ws, made)
    const a = made[1].ids.$a
    const plans = buildBatch({ ...ctx, ws }, [{ op: 'update_card_type', args: { type: 'ct-revenue', choices: [{ key: 'kind', rename: [{ from: 'ads', to: 'Ads' }] }] } }])
    expect(validate(plans, ws, ctx.actor)).toEqual({ ok: true })
    ws = project(ws, plans)
    expect(ws.cardTypes?.[0].fields?.find((f) => f.key === 'kind')?.options).toEqual(['sales', 'subscription', 'Ads'])
    expect(ws.cards.find((c) => c.id === a)?.values).toEqual({ kind: 'Ads' })
    expect(() => buildBatch({ ...ctx, ws }, [{ op: 'update_card_type', args: { type: 'ct-revenue', choices: [{ key: 'kind', rename: [{ from: 'tv', to: 'TV' }] }] } }])).toThrow(OpsRefused)
  })

  it('4.1: a type that holds cards: its card picks members, switched off each lets go in the same step', () => {
    const ctx = ctxOf()
    const plane = ctx.ws.pieces.find((p) => p.kind === 'plane')!.id
    const some = ctx.ws.cards.filter((c) => c.pieceId === plane).slice(0, 2).map((c) => c.id)
    const made = buildBatch(ctx, [
      { op: 'create_card_type', args: { name: 'Release', meaning: 'What ships together.', holds: true } },
      { op: 'create_card', args: { type: 'ct-release', plane, title: 'Pilot', fields: { memberIds: some }, handle: '$r' } },
    ])
    expect(JSON.stringify(validate(made, ctx.ws, ctx.actor))).toBe('{"ok":true}')
    let ws = project(ctx.ws, made)
    const r = made[1].ids.$r
    expect(ws.cards.find((c) => c.id === r)?.memberIds).toEqual(some)
    const def = withTypesOf(ws, () => findType('ct-release'))!
    expect(def.abilities.holds).toBe(true)
    expect(def.panel).toContain('holds')
    // A member taken out, by a change of its list.
    const less = buildBatch({ ...ctx, ws }, [{ op: 'update_card', args: { card: r, fields: { memberIds: some.slice(0, 1) } } }])
    ws = project(ws, less)
    expect(ws.cards.find((c) => c.id === r)?.memberIds).toEqual(some.slice(0, 1))
    // Switched off: the type says so and the card lets go, one plan.
    const off = buildBatch({ ...ctx, ws }, [{ op: 'update_card_type', args: { type: 'ct-release', holds: false } }])
    expect(off[0].label).toMatch(/let go of what 1 card held/)
    ws = project(ws, off)
    expect(ws.cards.find((c) => c.id === r)?.memberIds).toBeUndefined()
    expect(withTypesOf(ws, () => findType('ct-release'))?.abilities.holds).toBe(false)
    // A type that holds none refuses members.
    expect(() => buildBatch({ ...ctx, ws }, [{ op: 'update_card', args: { card: r, fields: { memberIds: some } } }])).toThrow(/holds no cards/)
    // Import keeps a holder's members, not a plain one's.
    const now = T
    const raw = { id: 'x', type: 'ct-release', x: 0, y: 0, memberIds: ['a', 'b'] }
    expect(cleanOwnCard(raw, now, ownTypeDef({ id: 'ct-release', name: 'Release', tone: 'gold', holds: true }))?.memberIds).toEqual(['a', 'b'])
    expect(cleanOwnCard(raw, now, ownTypeDef({ id: 'ct-release', name: 'Release', tone: 'gold' }))?.memberIds).toBeUndefined()
  })

  it('delete_card_type: refused while a card is of it, deleted once none is', () => {
    const ctx = ctxOf()
    const plane = ctx.ws.pieces.find((p) => p.kind === 'plane')!.id
    const made = buildBatch(ctx, [REVENUE, { op: 'create_card', args: { type: 'ct-revenue', plane, title: 'Ads', handle: '$a' } }])
    let ws = project(ctx.ws, made)
    expect(() => buildBatch({ ...ctx, ws }, [{ op: 'delete_card_type', args: { type: 'ct-revenue' } }])).toThrow(/1 card is revenue|1 card is Revenue/)
    ws = project(ws, buildBatch({ ...ctx, ws }, [{ op: 'delete', args: { ids: [made[1].ids.$a] } }]))
    const plans = buildBatch({ ...ctx, ws }, [{ op: 'delete_card_type', args: { type: 'ct-revenue' } }])
    expect(validate(plans, ws, ctx.actor)).toEqual({ ok: true })
    expect(project(ws, plans).cardTypes ?? []).toEqual([])
    expect(() => buildBatch({ ...ctx, ws }, [{ op: 'delete_card_type', args: { type: 'idea' } }])).toThrow(OpsRefused)
  })

  it('a person names a type first and says what it means after; the agent says at once', () => {
    const ctx = ctxOf()
    expect(() => buildBatch(ctx, [{ op: 'create_card_type', args: { name: 'Partner' } }])).toThrow(OpsRefused)
    const plans = buildBatch(ctx, [{ op: 'create_card_type', args: { name: 'Partner', meaningLater: true } }])
    expect(plans[0].writes[0].set).not.toHaveProperty('meaning')
    expect(validate(plans, ctx.ws, ctx.actor)).toEqual({ ok: true })
  })

  it('cleans a type and a card for import, keeping only what the rules take', () => {
    expect(cleanCardType({ id: 'customers', name: 'x', tone: 'gold' }, 1)).toBeNull()
    // One of Test an idea's six, as a workspace writes it (D-538 phase 4 step 4.3).
    expect(cleanCardType({ id: 'customer', name: 'x', tone: 'gold' }, 1)).toEqual({ name: 'x', tone: 'gold', createdAt: 1 })
    expect(cleanCardType({ id: 'ct-a', name: 'A', tone: 'gold', extra: 1, fields: [{ key: 'k', label: 'K', kind: 'weird' }] }, 1)).toEqual({ name: 'A', tone: 'gold', fields: [{ key: 'k', label: 'K', kind: 'text' }], createdAt: 1 })
    expect(cleanOwnCard({ id: 'c', type: 'ct-a', title: 't', x: 0, y: 0, values: { k: 'v', bad: {} }, junk: 1 }, 1, ownTypeDef({ id: 'ct-a', name: 'A', tone: 'gold', fields: [{ key: 'k', label: 'K', kind: 'text' }] }))).toEqual({ type: 'ct-a', title: 't', x: 0, y: 0, values: { k: 'v' }, createdAt: 1, updatedAt: 1 })
  })
})
