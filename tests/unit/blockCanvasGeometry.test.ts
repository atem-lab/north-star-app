// A block canvas's measures come from model/world.ts (BLOCKS_GRID, in grid steps), not from numbers of its own.
import { describe, expect, it } from 'vitest'
import { counterIds } from '../../src/ops/newId'
import { project } from '../../src/ops/project'
import { buildBatch } from '../../src/ops/registry'
import type { OpCtx } from '../../src/ops/types'
import { kindOf } from '../../src/model/labels'
import { GRID } from '../../src/model/grid'
import { BLOCKS_GRID } from '../../src/model/world'
import { ALICE, fixtureWs, T } from './fixtures/ws'

describe('a block canvas laid out by the world', () => {
  it("the first block sits a margin in, its card a pad and a head below the block's top", () => {
    const ctx: OpCtx = { ws: fixtureWs(), actor: ALICE, now: T + 1000, newId: counterIds('new') }
    const plans = buildBatch(ctx, [
      { op: 'create_block_canvas', args: { name: 'Model', canvas: 'main', bands: [{ columns: [[{ name: 'Who', type: 'customer', cards: [{ title: 'Readers' }] }]] }] } },
    ])
    const ws = project(ctx.ws, plans)
    const plane = ws.pieces.find((p) => p.name === 'Model')!
    const section = ws.labels.find((l) => l.pieceId === plane.id && kindOf(l) === 'section')!
    expect([section.x, section.y]).toEqual([BLOCKS_GRID.margin * GRID, BLOCKS_GRID.margin * GRID])
    const card = ws.cards.find((c) => c.pieceId === plane.id)!
    expect(card.x - section.x).toBe(BLOCKS_GRID.pad * GRID)
    expect(card.y - section.y).toBe((BLOCKS_GRID.head + BLOCKS_GRID.pad) * GRID)
  })
})
