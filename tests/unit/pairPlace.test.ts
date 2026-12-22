// The agent's orb and panel stand as a pair (D-535): neither covers the other, nor what they stand beside.
import { describe, expect, it } from 'vitest'
import { pairAt, roundBoxes, type Box } from '../../src/agent/ui/pairPlace'

const room = { l: 46, r: 1440, t: 14, b: 880 }
const panel = { w: 404, h: 420 }
const orb = 72
const home = { x: 1340, y: 790 }
const over = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const boxes = (p: ReturnType<typeof pairAt>) => ({ o: { ...p.orb, w: orb, h: orb }, p: { ...p.panel, ...panel } })
const inside = (b: Box) => b.x >= room.l && b.y >= room.t && b.x + b.w <= room.r && b.y + b.h <= room.b

describe('the agent’s pair', () => {
  it('at home, the panel stands left of the orb, both inside the window', () => {
    const p = boxes(pairAt({ target: null, home, panel, orb, room, gap: 12 }))
    expect(p.p.x + p.p.w).toBeLessThan(p.o.x)
    expect(inside(p.p) && inside(p.o)).toBe(true)
  })
  it('at a home on the left, the panel stands right of it', () => {
    const p = boxes(pairAt({ target: null, home: { x: 60, y: 400 }, panel, orb, room, gap: 12 }))
    expect(p.p.x).toBeGreaterThan(p.o.x + orb)
  })
  it('beside a card anywhere: nothing covers it, nothing covers the other', () => {
    for (const x of [60, 300, 640, 900, 1200])
      for (const y of [20, 300, 600, 760]) {
        const t = { x, y, w: 200, h: 100 }
        const p = boxes(pairAt({ target: t, home, panel, orb, room, gap: 12 }))
        expect([x, y, over(p.p, t), over(p.o, t), over(p.p, p.o), inside(p.p)]).toEqual([x, y, false, false, false, true])
      }
  })
  it('keeps its side while it fits, and leaves what it has just made in sight', () => {
    const t = { x: 600, y: 300, w: 200, h: 100 }
    expect(pairAt({ target: t, home, panel, orb, room, gap: 12, keep: 'left' }).way).toBe('left')
    expect(pairAt({ target: t, home, panel, orb, room, gap: 12, avoid: [{ x: 900, y: 300, w: 200, h: 100 }] }).way).toBe('left')
  })
  it('a target out of sight sends it home', () => {
    expect(pairAt({ target: { x: 3000, y: 0, w: 10, h: 10 }, home, panel, orb, room, gap: 12 }).orb).toEqual({ x: 1340, y: 790 })
  })
  it('the box round several', () => {
    expect(roundBoxes([{ x: 0, y: 5, w: 10, h: 10 }, { x: 20, y: 0, w: 10, h: 10 }])).toEqual({ x: 0, y: 0, w: 30, h: 15 })
    expect(roundBoxes([])).toBeNull()
  })
  it('stands one over the other where there is no room side by side', () => {
    const room = { l: 400, r: 780, t: 12, b: 690 }
    const p = pairAt({ target: null, home: { x: 708, y: 600 }, panel: { w: 380, h: 400 }, orb: 72, room, gap: 12 })
    expect(p.panel).toEqual({ x: 400, y: 290 })
    expect(p.orb).toEqual({ x: 708, y: 206 })
  })
})
