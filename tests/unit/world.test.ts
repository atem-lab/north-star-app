// The made-up world (src/memory/world.ts) as every live workspace now is (card types fix P9): Pazar keeps the six's cards
// in `cards` and a competitor's features in `items`, planted through the move's own converters, and reads back as the
// fixture it was made from. Every workspace is planted so, the small gallery one (`tiny`) too (card-types.md step 2.8).
import { describe, expect, it, vi } from 'vitest'

// The demo's clock lives on demo.html's window; its day is all the fixture reads.
vi.mock('../../src/demo/clock', () => ({ DEMO_DAY: Date.UTC(2026, 9, 20, 9, 0) }))
import { docsOf } from '../../src/memory/world'
import { WID, pazar, workspace } from '../../src/demo/fixtures/pazar'
import { WID as TINY, tiny, workspace as tinyWs } from '../../src/demo/fixtures/tiny'
import { cardsMoved } from '../../src/model/cardMove'
import { fromDocs, WS_COLLECTIONS, type Docs, type RawDoc } from '../../src/model/fromDocs'

// The planted docs read back as the listeners would get them.
function readBack(wid: string, docs: Record<string, object>): Docs {
  const out = Object.fromEntries(WS_COLLECTIONS.map((c) => [c, [] as RawDoc[]])) as Docs
  for (const [path, d] of Object.entries(docs)) {
    const bits = path.split('/')
    if (bits.length !== 4 || bits[1] !== wid) continue
    const coll = bits[2] as keyof Docs
    if (coll in out) out[coll].push({ ...(d as Record<string, unknown>), id: bits[3] })
  }
  return out
}
const byId = <T extends { id: string }>(l: readonly T[]) => [...l].sort((a, b) => (a.id < b.id ? -1 : 1))

describe('the made-up world', () => {
  const ws = { ...pazar, wid: WID, workspace }
  const docs = docsOf(ws)
  const paths = Object.keys(docs)

  it('Pazar is a moved workspace', () => expect(cardsMoved(workspace)).toBe(true))

  it("plants Pazar's cards in `cards` and its feature rows in `items`, nothing in the old collections", () => {
    for (const old of ['customers', 'problems', 'competitors', 'ideas', 'features', 'packages', 'competitorFeatures'])
      expect(paths.filter((p) => p.startsWith(`workspaces/${WID}/${old}/`))).toEqual([])
    expect(paths.filter((p) => p.startsWith(`workspaces/${WID}/cards/`)).length).toBe(pazar.cards.length)
    expect(paths.filter((p) => p.startsWith(`workspaces/${WID}/items/`)).length).toBe(pazar.competitorFeatures.length)
    const office = docs[`workspaces/${WID}/cards/c-office`] as Record<string, unknown>
    expect(office.type).toBe('customer')
    expect(office.title).toBe('Office workers')
  })

  it('reads back as the fixture', () => {
    const back = fromDocs(readBack(WID, docs))
    expect(byId(back.cards)).toEqual(byId(pazar.cards))
    expect(byId(back.competitorFeatures)).toEqual(byId(pazar.competitorFeatures))
  })

  it('a workspace whose fixture says nothing of the move is planted moved too', () => {
    expect(cardsMoved(tinyWs)).toBe(false)
    const small = docsOf({ ...tiny, wid: TINY, workspace: tinyWs })
    expect(cardsMoved(small[`workspaces/${TINY}`])).toBe(true)
    expect(Object.keys(small).some((p) => p.startsWith(`workspaces/${TINY}/customers/`))).toBe(false)
    expect(Object.keys(small).some((p) => p.startsWith(`workspaces/${TINY}/cards/`))).toBe(true)
  })
})
