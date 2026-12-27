// A card's face finished (D-538, founder-bundle.md §8 step 1.5): a made type puts each field by the badge, as a row, at
// the foot or only in its panel, each in a look that fits its kind there (row, word, chip, lamp, text, bar), and its
// cards may be wide. Kept on the type as one map (`face`), cleaned on import, read by the agent.
import { describe, expect, it } from 'vitest'
import { counterIds } from '../../src/ops/newId'
import { validate } from '../../src/ops/validate'
import { project } from '../../src/ops/project'
import { buildBatch } from '../../src/ops/registry'
import { DELETE, OpsRefused, type OpCtx } from '../../src/ops/types'
import { ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { looksFor } from '../../src/model/faceLooks'
import { cleanCardType } from '../../src/model/clean'
import { showOwnTypes } from '../../src/model/cardTypes'
import { CARD, CARD_WIDE_W, cardWidth } from '../../src/model/cards'
import { typeText } from '../../src/agent/read/ownTypes'
import { ALICE, fixtureWs, T } from './fixtures/ws'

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
const typeOf = (ws: Ws, id = 'ct-deal') => ws.cardTypes!.find((t) => t.id === id) as CardTypeDoc

const DEAL = {
  op: 'create_card_type',
  args: {
    name: 'Deal',
    meaning: 'A sale we are working on.',
    wide: true,
    fields: [
      { label: 'health', kind: 'choice', options: ['red', 'amber', 'green'], show: 'head', look: 'lamp' },
      { label: 'size', kind: 'choice', options: ['S', 'M', 'L', 'XL'], show: 'face', look: 'bar' },
      { label: 'notes', kind: 'long', show: 'face', look: 'text' },
      { label: 'value', kind: 'money', show: 'foot', look: 'word' },
      { label: 'owner', kind: 'text', show: 'foot' },
      { label: 'source', kind: 'text', show: 'panel' },
    ],
  },
}
function withDeal() {
  const { ws } = run(fixtureWs(), [DEAL])
  showOwnTypes((ws.cardTypes as CardTypeDoc[]).map(ownTypeDef))
  return ws
}

describe("a made type's face", () => {
  it('each field in its place and look; wide cards are 12 grid steps', () => {
    const ws = withDeal()
    const doc = typeOf(ws)
    // Kept on the type as one map, never on the fields.
    expect(doc.face).toEqual({ looks: { health: 'lamp', size: 'bar', notes: 'text', value: 'word' }, wide: true })
    expect(doc.fields!.every((f) => !('look' in f))).toBe(true)
    const { face } = ownTypeDef(doc)
    expect(face).toEqual({ head: 'health', rows: ['size', 'notes'], foot: ['value', 'owner'], looks: { health: 'lamp', size: 'bar', notes: 'text', value: 'word' }, wide: true })
    expect(cardWidth('ct-deal')).toBe(CARD_WIDE_W)
    expect(cardWidth('idea')).toBe(CARD.w)
  })

  it('a look must fit its kind there; one field by the badge; the foot holds three with a plan', () => {
    const base = fixtureWs()
    const field = (f: Record<string, unknown>, more: Record<string, unknown> = {}) => [{ op: 'create_card_type', args: { name: 'X', meaning: 'x', ...more, fields: [f] } }]
    expect(refusal(base, field({ label: 'note', kind: 'long', show: 'face', look: 'bar' }))).toMatch(/note can't look like a bar on the face/)
    expect(refusal(base, field({ label: 'note', kind: 'long', show: 'head' }))).toMatch(/too long to stand by the badge/)
    expect(refusal(base, field({ label: 'tier', kind: 'choice', options: ['a'], show: 'head' }, { plan: true }))).toMatch(/tier can't stand by the badge/)
    expect(refusal(base, field({ label: 'x', kind: 'text', look: 'shiny' }))).toMatch(/shiny isn't a look/)
    const two = [{ op: 'create_card_type', args: { name: 'X', meaning: 'x', fields: [{ label: 'a', kind: 'text', show: 'head' }, { label: 'b', kind: 'text', show: 'head' }] } }]
    expect(refusal(base, two)).toMatch(/only one field stands by the badge/)
    const feet = [{ op: 'create_card_type', args: { name: 'X', meaning: 'x', plan: true, fields: [{ label: 'a', kind: 'text', show: 'foot' }, { label: 'b', kind: 'text', show: 'foot' }] } }]
    expect(refusal(base, feet)).toMatch(/foot shows at most 1 fields beside its plan/)
    expect(looksFor('choice', 'head')).toEqual(['word', 'lamp', 'chip'])
    expect(looksFor('long', 'foot')).toEqual(['row'])
  })

  it('placed anew, a look that no longer fits goes; a look changed alone; wide switched off', () => {
    const ws = withDeal()
    // The bar moved to the foot, where a bar can't be: its look goes, the place first's (row).
    const moved = run(ws, [{ op: 'update_card_type', args: { type: 'ct-deal', place: [{ key: 'size', show: 'foot' }, { key: 'owner', show: 'panel' }] } }]).ws
    expect(typeOf(moved).face?.looks).toEqual({ health: 'lamp', notes: 'text', value: 'word' })
    expect(ownTypeDef(typeOf(moved)).face.foot).toEqual(['size', 'value'])
    const chip = run(moved, [{ op: 'update_card_type', args: { type: 'ct-deal', place: [{ key: 'health', look: 'chip' }] } }]).ws
    expect(typeOf(chip).face?.looks?.health).toBe('chip')
    const { plans } = run(chip, [{ op: 'update_card_type', args: { type: 'ct-deal', wide: false } }])
    expect((plans[0].writes[0] as { patch: Record<string, unknown> }).patch.face).toEqual({ looks: { health: 'chip', notes: 'text', value: 'word' } })
  })

  it('a plan switched on takes the badge: the field there moves to the face', () => {
    const ws = withDeal()
    const planned = run(ws, [{ op: 'update_card_type', args: { type: 'ct-deal', place: [{ key: 'notes', show: 'panel' }, { key: 'owner', show: 'panel' }, { key: 'value', show: 'panel' }] } }, { op: 'update_card_type', args: { type: 'ct-deal', plan: true } }]).ws
    const def = ownTypeDef(typeOf(planned))
    expect(def.face.head).toBe('priority')
    expect(def.face.rows).toEqual(['health', 'size'])
    expect(typeOf(planned).fields!.find((f) => f.key === 'health')!.show).toBe('face')
    // Its lamp went with the badge: by default a row.
    expect(def.face.looks?.health).toBeUndefined()
  })

  it('an import keeps the looks of fields that came and a wide card, nothing crafted', () => {
    const doc = typeOf(withDeal())
    const clean = cleanCardType({ ...doc, face: { looks: { ...doc.face!.looks, ghost: 'chip', owner: 'shiny' }, wide: true, more: 1 } } as never, T)
    expect(clean.face).toEqual({ looks: { health: 'lamp', size: 'bar', notes: 'text', value: 'word' }, wide: true })
    expect(cleanCardType({ ...doc, face: 'big' } as never, T).face).toBeUndefined()
  })

  it('the agent reads where each shows and how', () => {
    const def = ownTypeDef(typeOf(withDeal()))
    expect(typeText(def)).toContain('face: by the badge health (lamp); rows size (bar), notes (text); foot value (word), owner; wide')
  })

  it('a field placed in the panel keeps no look; DELETE when the map empties', () => {
    const ws = withDeal()
    const { plans } = run(ws, [{ op: 'update_card_type', args: { type: 'ct-deal', wide: false, place: ['health', 'size', 'notes', 'value'].map((key) => ({ key, show: 'panel' })) } }])
    expect((plans[0].writes[0] as { patch: Record<string, unknown> }).patch.face).toBe(DELETE)
  })
})
