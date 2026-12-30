// D-538 phase 4 step 4.4: a competitor's feature row keeps its match itself (`ours`), as any list's row; an old
// comparison's match is read into it until the move. Deleting or merging the card of ours takes the match along.
import { describe, expect, it } from 'vitest'
import { counterIds } from '../../src/ops/newId'
import { validate } from '../../src/ops/validate'
import { project } from '../../src/ops/project'
import type { OpCtx, Plan } from '../../src/ops/types'
import { deleteThings } from '../../src/ops/cards'
import { mergeCards } from '../../src/ops/merge'
import { updateCompetitorFeature } from '../../src/ops/features'
import { featureRowsFrom } from '../../src/model/fromDocs'
import { featureMatches } from '../../src/model/shapes'
import { ALICE, fixtureWs, ID, T } from './fixtures/ws'

const ctxOf = (ws = fixtureWs()): OpCtx => ({ ws, actor: ALICE, now: T + 1, newId: counterIds('new') })
function run(ctx: OpCtx, plans: Plan[]) {
  expect(validate(plans, ctx.ws, ctx.actor)).toEqual({ ok: true })
  return project(ctx.ws, plans)
}

describe("a competitor's feature row's match", () => {
  it('its own, else an old comparison pointing at it', () => {
    const items = [
      { id: 'a', cardId: 'k', list: 'features', values: { name: 'A' }, ours: 'f1' },
      { id: 'b', cardId: 'k', list: 'features', values: { name: 'B' } },
      { id: 'c', cardId: 'k', list: 'features', values: { name: 'C' } },
    ]
    const old = [{ id: 'f2_k', featureId: 'f2', competitorId: 'k', competitorFeatureId: 'a' }, { id: 'f3_k', featureId: 'f3', competitorId: 'k', competitorFeatureId: 'b' }]
    const rows = featureRowsFrom([], items, old)
    expect(rows.map((r) => [r.id, r.ours])).toEqual([['a', 'f1'], ['b', 'f3'], ['c', undefined]])
  })
  it('a pair once, for what a pair is (a cell)', () => {
    const rows = [{ id: 'a', competitorId: 'k', ours: 'f1' }, { id: 'b', competitorId: 'k', ours: 'f1' }, { id: 'c', competitorId: 'j', ours: 'f1' }]
    expect(featureMatches(rows)).toEqual([{ featureId: 'f1', competitorId: 'k', rowId: 'a' }, { featureId: 'f1', competitorId: 'j', rowId: 'c' }])
  })
  it('the card of ours deleted: the row stays, unmatched', () => {
    let ctx = ctxOf()
    const ws = run(ctx, [updateCompetitorFeature(ctx, { feature: ID.cf1, ours: ID.loyalty })])
    ctx = ctxOf(ws)
    const after = run(ctx, [deleteThings(ctx, { ids: [ID.loyalty] })])
    expect(after.competitorFeatures.find((f) => f.id === ID.cf1)).toMatchObject({ competitorId: ID.orderly })
    expect(after.competitorFeatures.find((f) => f.id === ID.cf1)?.ours).toBeUndefined()
  })
  it('the card of ours merged: the row matches the kept one', () => {
    let ctx = ctxOf()
    const ws = run(ctx, [updateCompetitorFeature(ctx, { feature: ID.cf1, ours: ID.loyalty })])
    ctx = ctxOf(ws)
    const after = run(ctx, [mergeCards(ctx, { keep: ID.qr, merge: [ID.loyalty] })])
    expect(after.competitorFeatures.find((f) => f.id === ID.cf1)?.ours).toBe(ID.qr)
  })
})
