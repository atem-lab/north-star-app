// Where the agent's orb and its panel stand (D-535, docs/specs/agent-live.md §2): always as a pair, the orb beside the
// panel, never in it, never under it. Asked about something, the pair stands beside that thing without covering it;
// else at the orb's home, the panel on whichever side has the room. Pure: tests/unit/pairPlace.test.ts.
import type { Point } from '../../ui/foundation/spring'

export type Box = { x: number; y: number; w: number; h: number }
export type Room = { l: number; r: number; t: number; b: number }
export type Way = 'right' | 'left' | 'below' | 'above'
export type Pair = { orb: Point; panel: Point; way: Way | null }

const over = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(lo, v), Math.max(lo, hi))

// `home`: the orb's top left with nothing to stand by. `keep`: the side it is on now, kept while it fits, so nothing
// jumps as the canvas moves a little. `avoid`: things it shouldn't cover either (what it has just put down).
export function pairAt(o: { target: Box | null; home: Point; panel: { w: number; h: number }; orb: number; room: Room; gap: number; keep?: Way | null; avoid?: Box[] }): Pair {
  const { target: t, home, panel: p, orb, room, gap } = o
  const seen = t && t.x < room.r && t.x + t.w > room.l && t.y < room.b && t.y + t.h > room.t
  // Too narrow for the two side by side (a panel docked in a small window): one over the other.
  if (room.r - room.l < orb + gap + p.w) {
    const y = clamp(room.b - p.h, room.t + orb + gap, room.b - p.h)
    return { orb: { x: room.r - orb, y: p.h ? Math.max(room.t, y - gap - orb) : clamp(home.y, room.t, room.b - orb) }, panel: { x: clamp(room.r - p.w, room.l, room.r), y }, way: null }
  }
  if (!t || !seen) {
    const at = { x: clamp(home.x, room.l, room.r - orb), y: clamp(home.y, room.t, room.b - orb) }
    const left = at.x - gap - p.w >= room.l
    const right = at.x + orb + gap + p.w <= room.r
    // The side with the most room where neither has enough: the panel to the edge there, the orb moved off it.
    const x = left ? at.x - gap - p.w : right ? at.x + orb + gap : clamp(room.r - orb - gap - p.w, room.l, room.r)
    const orbX = left || right ? at.x : Math.min(room.r - orb, x + p.w + gap)
    return { orb: { x: orbX, y: at.y }, panel: { x, y: clamp(at.y + orb - p.h, room.t, room.b - p.h) }, way: null }
  }
  const midY = clamp(t.y + t.h / 2 - orb / 2, room.t, room.b - orb)
  const panelY = clamp(t.y - gap, room.t, room.b - p.h)
  const wide = orb + gap + p.w
  const x = clamp(t.x, room.l, room.r - wide)
  const ways: Record<Way, Pair & { fits: boolean }> = {
    right: { way: 'right', orb: { x: t.x + t.w + gap, y: midY }, panel: { x: t.x + t.w + gap + orb + gap, y: panelY }, fits: t.x + t.w + gap + wide <= room.r && p.h <= room.b - room.t },
    left: { way: 'left', orb: { x: t.x - gap - orb, y: midY }, panel: { x: t.x - gap - orb - gap - p.w, y: panelY }, fits: t.x - gap - wide >= room.l && p.h <= room.b - room.t },
    below: { way: 'below', orb: { x, y: t.y + t.h + gap }, panel: { x: x + orb + gap, y: t.y + t.h + gap }, fits: t.y + t.h + gap + Math.max(p.h, orb) <= room.b && wide <= room.r - room.l },
    above: { way: 'above', orb: { x, y: t.y - gap - orb }, panel: { x: x + orb + gap, y: t.y - gap - p.h }, fits: t.y - gap - Math.max(p.h, orb) >= room.t && wide <= room.r - room.l },
  }
  const order: Way[] = ['right', 'left', 'below', 'above']
  const free = (w: Way) => ways[w].fits && !(o.avoid ?? []).some((a) => over(a, { ...ways[w].panel, ...p }) || over(a, { ...ways[w].orb, w: orb, h: orb }))
  const way = o.keep && ways[o.keep].fits ? o.keep : (order.find(free) ?? order.find((w) => ways[w].fits))
  if (way) return { orb: ways[way].orb, panel: ways[way].panel, way }
  // No side has the room (a card as big as the window): the panel against the right edge, the orb before it.
  const at = clamp(room.r - p.w, room.l, room.r)
  return { orb: { x: Math.max(room.l, at - gap - orb), y: midY }, panel: { x: at, y: panelY }, way: null }
}

// The box round several.
export function roundBoxes(boxes: Box[]): Box | null {
  if (!boxes.length) return null
  const x = Math.min(...boxes.map((b) => b.x))
  const y = Math.min(...boxes.map((b) => b.y))
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y }
}
