// What the agent is told about a workspace's own card types as it changes things (the paid runs of 2026-12-20, D-525):
// its replies read a made type's fields with no type shown on any screen, and what would leave a type half set up is
// refused or said, with what puts it right. A person's own steps are never refused for it.
import { beforeEach, describe, expect, it } from 'vitest'
import { CASES, loadFixture } from '../../evals/fixtures'
import { runChange } from '../../src/agent/change'
import { viewOf } from '../../src/agent/changeset'
import type { AgentEnv } from '../../src/agent/contract'
import { makeIds } from '../../src/agent/read'
import { AGENT_TOOLS } from '../../src/agent/tools'
import { forgetOwnTypes } from '../../src/model/cardTypes'
import { tableRows } from '../../src/model/lens'
import type { TableSetup } from '../../src/model/table'
import { counterIds } from '../../src/ops/newId'
import { buildBatch } from '../../src/ops/registry'

const live = loadFixture('medium-types')
function setup() {
  const env = { actor: { uid: 'u-ayse', role: 'owner', agent: true }, ids: makeIds(), now: () => 1793707200000, newId: counterIds('help'), settings: {}, ui: {} } as unknown as AgentEnv
  env.getWs = () => viewOf(env.changes, live)
  env.liveWs = () => live
  const change = (...ops: [string, Record<string, unknown>, string?][]) => runChange(env, { ops: ops.map(([op, args, why]) => ({ op, args, ...(why ? { why } : {}) })) })
  return { env, change }
}
const deck = (more: Record<string, unknown>) => ['create_piece', { kind: 'deck', canvas: 'main', name: 'Cases', deck: { holds: 'cards', rules: [{ field: 'type', values: [CASES.type] }], ...more } }] as [string, Record<string, unknown>]

// As on the server: no workspace's types shown anywhere.
beforeEach(() => forgetOwnTypes())

describe('a deck of a made type', () => {
  it('is said as it is, by a field given by its plain name, when made and when read', async () => {
    const { env, change } = setup()
    const r = await change(deck({ col_field: 'decision' }))
    expect(r.ok).toBe(true)
    expect(r.text).toMatch(/holds cards: 5 cards by Business case · Decision/)
    expect(r.text).not.toMatch(/gone/)
    const p = env.changes!.items[0].made[0]
    const seen = await AGENT_TOOLS.find((t) => t.def.name === 'view')!.run(env, { piece: env.ids.short('piece', p) })
    expect(seen.text).toMatch(/Business case · Decision/)
  })
  it('by a field the type lacks is refused, with the way there; then stands', async () => {
    const { change } = setup()
    const r = await change(deck({ col_field: 'effort', row_field: 'impact' }))
    expect(r.ok).toBe(false)
    expect(r.text).toMatch(/Business case has no effort.*plan: true/)
    const ok = await change(['update_card_type', { type: CASES.type, plan: true }], deck({ col_field: 'effort', row_field: 'impact' }))
    expect(ok.text).toMatch(/holds cards: 5 cards by effort × impact/)
  })
  it('by cards picked by hand too; a person setting one up is not refused', async () => {
    const { change } = setup()
    expect((await change(deck({ rules: [], cards: [CASES.maps], col_field: 'status' }))).text).toMatch(/has no status.*tested: true/)
    const [op, args] = deck({ col_field: 'effort' })
    const ctx = { ws: live, actor: { uid: 'u-ayse', role: 'owner' as const }, now: 1, newId: counterIds('p') }
    expect(() => buildBatch(ctx, [{ op, args }])).not.toThrow()
  })
})

describe('rating a type', () => {
  const add = ['Priority', 'Impact', 'Effort'].map((label) => ({ label }))
  it("a plan's fields by hand are refused for plan: true; one of the names alone is a field", async () => {
    const { change } = setup()
    expect((await change(['update_card_type', { type: CASES.type, add }])).text).toMatch(/plan: true instead/)
    expect((await change(['create_card_type', { name: 'Bet', meaning: 'what we try', fields: add }])).text).toMatch(/plan: true instead/)
    expect((await change(['update_card_type', { type: CASES.type, add: [add[0]] }])).ok).toBe(true)
  })
})

describe('what is said after a change', () => {
  it('others are for a type that is like nothing: how the filter lists it, until it does', async () => {
    const make = (more: Record<string, unknown>) =>
      setup().change(['create_card_type', { name: 'Team', meaning: 'one of our teams', handle: '$t', ...more }], ['create_card', { type: '$t', plane: 'Bets', title: 'Kitchen', handle: '$k' }], ['link', { from: CASES.preorder, to: '$k', kind: 'for' }])
    expect((await make({})).text).toMatch(/Note: .*"Team".*role: 'who'/)
    expect((await make({ role: 'who' })).text).not.toMatch(/Note:/)
  })
  it('a table of every card of a type by hand; not one of some', async () => {
    const table = (cards: string[]) => setup().change(['create_piece', { kind: 'table', canvas: 'main', name: 'Cases', table: { template: 'blank', cards, columns: [{ field: 'cost' }, { field: 'gain' }], sort: { col: 'gain', desc: true } } }])
    const all = live.cards.filter((c) => (c.type as string) === CASES.type).map((c) => c.id)
    const r = await table(all)
    expect(r.ok).toBe(true)
    expect(r.text).toMatch(/Note: .*by a rule instead/)
    expect((await table(all.slice(1))).text).not.toMatch(/Note:/)
  })
  it('a blank table given a rule follows it', async () => {
    const { env, change } = setup()
    await change(['create_piece', { kind: 'table', canvas: 'main', name: 'Cases', table: { template: 'blank', rules: [{ field: 'type', values: [CASES.type] }], columns: [{ field: 'gain' }] } }])
    const t = env.getWs().pieces.find((p) => p.id === env.changes!.items[0].made[0])!.table as TableSetup
    expect(tableRows(t, env.getWs().cards)).toHaveLength(5)
  })
})
