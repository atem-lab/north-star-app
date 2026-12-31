// What a review of D-536 found (2026-12-23), each held: a stage's meanings kept when a value is added; counts of a type
// or field gone let go of with it, never blocking a later change; brought and imported types' counts following them;
// an ability switched on in the same change counting; the stage's field staying on the face; money glued to its code;
// done of all only over cards that have a stage.
import { describe, expect, it } from 'vitest'
import { fixtureDocs, wsFrom, ALICE, T } from './fixtures/ws'
import { deleteCardType, updateCardType } from '../../src/ops/cardTypes'
import { sixDocs } from '../../src/model/packs/founder'
import { bringTypes } from '../../src/ops/bringTypes'
import { cleanCardTypes } from '../../src/model/clean'
import { PACK_TYPES } from '../../src/model/packs/more'
import { stageOf } from '../../src/model/stage'
import { ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { ownValues } from '../../src/ops/ownCards'
import { countFor, countWorld } from '../../src/model/counts'
import { withTypesOf } from '../../src/model/fromDocs'
import { OpsRefused, type OpCtx } from '../../src/ops/types'
import type { Card } from '../../src/model/cards'

const ctx = (types: CardTypeDoc[]): OpCtx => {
  const d = fixtureDocs()
  d.cardTypes = types as never
  return { ws: wsFrom(d), actor: ALICE, now: T, newId: () => 'n' }
}
const BUG: CardTypeDoc = { id: 'ct-bug', name: 'Bug', tone: 'gold', createdAt: 1, fields: [{ key: 'state', label: 'State', kind: 'choice', options: ['todo', 'doing', 'done'], show: 'face' }, { key: 'note', label: 'Note', kind: 'text', show: 'face' }], stage: { key: 'state' } }
const DEAL: CardTypeDoc = { id: 'ct-deal', name: 'Deal', tone: 'lime', createdAt: 2, fields: [{ key: 'worth', label: 'Worth', kind: 'money', show: 'panel' }] }
const ACCOUNT: CardTypeDoc = { id: 'ct-account', name: 'Account', tone: 'sand', createdAt: 3, counts: [{ what: 'count', over: 'linked', of: 'ct-deal' }, { what: 'sum', over: 'linked', of: 'ct-deal', field: 'worth' }] }
const patchOf = (p: { writes: { id: string; patch?: Record<string, unknown> }[] }, id: string) => p.writes.find((w) => w.id === id)?.patch

describe('a stage when its values change', () => {
  it('a value added keeps what the others mean', () => {
    const p = updateCardType(ctx([BUG]), { type: 'ct-bug', choices: [{ key: 'state', add: ['archived'] }] })
    const after = { ...BUG, ...patchOf(p, 'ct-bug') } as CardTypeDoc
    const s = stageOf(after.stage, after.fields!)!
    expect(Object.fromEntries(s.values.map((v) => [v.value, v.means]))).toMatchObject({ todo: 'todo', doing: 'going', done: 'done' })
  })
  it('a change to another field leaves the stage’s field on the face', () => {
    const p = updateCardType(ctx([BUG]), { type: 'ct-bug', rename: [{ key: 'note', label: 'Notes' }] })
    const fields = patchOf(p, 'ct-bug')!.fields as { key: string; show: string }[]
    expect(fields.find((f) => f.key === 'state')!.show).toBe('face')
  })
})

describe('counts of something gone', () => {
  it('deleting a type takes the others’ counts of it, in the same step', () => {
    const p = deleteCardType(ctx([DEAL, ACCOUNT]), { type: 'ct-deal' })
    expect(patchOf(p, 'ct-account')?.counts).toEqual({ $delete: true })
  })
  it("one of Test an idea's six is never deleted alone, even held here (it goes with its bundle)", () => {
    const six = { ...sixDocs().find((t) => t.id === 'idea')!, bundle: 'founder' } as CardTypeDoc
    expect(() => deleteCardType(ctx([six]), { type: 'idea' })).toThrow(/one of Test an idea's six/)
  })
  it('dropping a summed field takes that sum from the others', () => {
    const p = updateCardType(ctx([DEAL, ACCOUNT]), { type: 'ct-deal', drop: ['worth'] })
    expect(patchOf(p, 'ct-account')?.counts).toEqual([{ what: 'count', over: 'linked', of: 'ct-deal' }])
  })
  it('one left from before never blocks changing another', () => {
    const stale: CardTypeDoc = { ...ACCOUNT, counts: [{ what: 'count', over: 'linked', of: 'ct-gone' }, { what: 'count', over: 'linked', of: 'ct-deal' }] }
    const p = updateCardType(ctx([DEAL, stale]), { type: 'ct-account', counts: [{ what: 'count', over: 'linked', of: 'ct-gone' }, { what: 'count', over: 'linked', of: 'ct-deal', words: 'deals' }] })
    expect(patchOf(p, 'ct-account')?.counts).toEqual([{ what: 'count', over: 'linked', of: 'ct-deal', words: 'deals' }])
  })
  it('a new one of a type not there is still refused', () => {
    expect(() => updateCardType(ctx([DEAL, ACCOUNT]), { type: 'ct-account', counts: [{ what: 'count', over: 'linked', of: 'ct-nope' }] })).toThrow(OpsRefused)
  })
})

describe('abilities switched in the same change', () => {
  it('holding switched on with a count of members is taken', () => {
    const p = updateCardType(ctx([DEAL, ACCOUNT]), { type: 'ct-account', holds: true, counts: [{ what: 'count', over: 'members' }] } as never)
    expect(patchOf(p, 'ct-account')?.counts).toEqual([{ what: 'count', over: 'members' }])
  })
  it('holding switched off lets its members count go', () => {
    const holder: CardTypeDoc = { ...ACCOUNT, holds: true, counts: [{ what: 'count', over: 'members' }] }
    const p = updateCardType(ctx([DEAL, holder]), { type: 'ct-account', holds: false } as never)
    expect(patchOf(p, 'ct-account')?.counts).toEqual({ $delete: true })
  })
})

describe('types brought and imported', () => {
  it('a count follows its type to the one of that name here', () => {
    const mine: CardTypeDoc = { id: 'ct-deals', name: 'Deal', tone: 'chalk', createdAt: 1, fields: [{ key: 'worth', label: 'Worth', kind: 'money', show: 'panel' }] }
    const p = bringTypes({ ws: { cardTypes: [mine] }, now: 100, actor: { uid: 'alice', name: 'Alice' } as never }, PACK_TYPES.sales)
    const account = p.writes.find((w) => w.set && (w.set as { name: string }).name === 'Account')!.set as CardTypeDoc
    for (const c of account.counts ?? []) if (c.of) expect(c.of).toBe('ct-deals')
  })
  it('an import drops a count of a type that didn’t come', () => {
    const { types } = cleanCardTypes([ACCOUNT] as never, 1)
    expect(types[0].fields.counts).toBeUndefined()
  })
})

describe('money and done of all', () => {
  it('a code may touch the number', () => {
    const def = ownTypeDef(DEAL)
    expect(withTypesOf({ cardTypes: [DEAL] } as never, () => ownValues('update_card', def, { Worth: '1200EUR' }))).toEqual({ worth: 1200 })
  })
  it('a card with no stage is left out of done of all', () => {
    const HOLDER: CardTypeDoc = { id: 'ct-box', name: 'Box', tone: 'slate', createdAt: 4, holds: true }
    const card = (id: string, type: string, values = {}, more = {}) => ({ id, type, pieceId: 'p', title: id, x: 0, y: 0, values, ...more }) as unknown as Card
    const cards = [card('box', 'ct-box', {}, { memberIds: ['b1', 'd1'] }), card('b1', 'ct-bug', { state: 'done' }), card('d1', 'ct-deal')]
    const n = withTypesOf({ cardTypes: [BUG, DEAL, HOLDER] } as never, () => countFor(cards[0], { what: 'done', over: 'members' }, countWorld(cards, [], []), ownTypeDef(HOLDER)))
    expect(n.value).toBe('1/1')
  })
})
