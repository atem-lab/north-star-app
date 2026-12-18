// Where the map of types (TypeMap.tsx, D-517) puts each type and each link's word: nobody places them. Left to right by
// what links to what (a type stands right of those it links to), the rows picked so lines pass over as few other types
// and cross as few other lines as they can (every other column half a row lower, so a line between two columns seldom runs
// through the one between them); a type with no link at all stands in the rows at the foot. The same types
// and links always give the same map. Pure: places are fractions of the map, 0 to 1.
// The map's page in the card types window's list, beside the types' ids (as viewStore's NEW_TYPE is).
export const TYPE_MAP = '+map'

type Link = { from: string; to: string }
type At = { x: number; y: number }
export type MapLayout = { at: ReadonlyMap<string, At>; words: readonly At[]; cols: number; rows: number }

// At least this many columns, rows a column has to choose from, and passes over the types moving each to a better row.
const COLS = 4
const ROWS = 4
const PASSES = 6
// Half a type's block and half a word, in columns and rows, for what passes over what.
const BLOCK = { w: 0.36, h: 0.3 }
const WORD = { w: 0.24, h: 0.2 }
// Where a word may stand on its line, the middle first.
const ALONG = [0.5, 0.42, 0.58, 0.34, 0.66, 0.27, 0.73]
// Up to this many types, several first orders are tried and the best map kept; past it, one (it would take too long).
const TRIED = 16

// Whether the line a–b comes within a box round c (in columns and rows).
function passes(a: At, b: At, c: At, box: { w: number; h: number }): boolean {
  let from = 0
  let to = 1
  for (const [p, d, lo, hi] of [
    [a.x, b.x - a.x, c.x - box.w, c.x + box.w],
    [a.y, b.y - a.y, c.y - box.h, c.y + box.h],
  ]) {
    if (d === 0) {
      if (p < lo || p > hi) return false
      continue
    }
    const t = [(lo - p) / d, (hi - p) / d]
    from = Math.max(from, Math.min(...t))
    to = Math.min(to, Math.max(...t))
  }
  return from < to
}
const side = (a: At, b: At, c: At) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x))
const cross = (a: At, b: At, c: At, d: At) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0

export function typeMapLayout(ids: readonly string[], all: readonly Link[]): MapLayout {
  const known = new Set(ids)
  const links = all.filter((l) => known.has(l.from) && known.has(l.to))
  const linked = ids.filter((id) => links.some((l) => l.from === id || l.to === id))
  const loose = ids.filter((id) => !linked.includes(id))

  // The column: one past the furthest type it links to; a link that comes back round counts for nothing.
  const depth = new Map<string, number>()
  const deep = (id: string, on: ReadonlySet<string>): number => {
    const had = depth.get(id)
    if (had !== undefined) return had
    const path = new Set(on).add(id)
    const d = Math.max(0, ...links.filter((l) => l.from === id && !path.has(l.to)).map((l) => deep(l.to, path) + 1))
    depth.set(id, d)
    return d
  }
  linked.forEach((id) => deep(id, new Set()))
  const cols = Math.max(COLS, ...linked.map((id) => depth.get(id)! + 1))
  const columns = Array.from({ length: cols }, (_, c) => linked.filter((id) => depth.get(id) === c))
  const rows = linked.length ? Math.max(ROWS, ...columns.map((c) => c.length + 1)) : 0
  // A type's place: its column, and its row with the column's half.
  const spot = (x: number, row: number): At => ({ x, y: row + (x % 2) / 2 })

  // Rows, spread evenly first, then each type moved to the free row (or swapped) that costs least.
  const at = new Map<string, At>()
  const start = (turn: number) =>
    columns.forEach((c, x) => c.forEach((_, i) => at.set(c[(i + turn * (x + 1)) % c.length], spot(x, (Math.floor(((i + 0.5) * rows) / c.length) + turn) % rows))))
  // What the lines of these types cost, and every line passing over one of them: all a move of them changes.
  const cost = (moved: readonly string[]): number => {
    let n = 0
    links.forEach((l, i) => {
      const a = at.get(l.from)!
      const b = at.get(l.to)!
      const mine = moved.includes(l.from) || moved.includes(l.to)
      if (mine) n += Math.abs(a.y - b.y) * 0.1
      for (const id of mine ? linked : moved) if (id !== l.from && id !== l.to && passes(a, b, at.get(id)!, BLOCK)) n += 8
      if (mine) links.forEach((k, j) => {
        if ((j > i || !(moved.includes(k.from) || moved.includes(k.to))) && cross(a, b, at.get(k.from)!, at.get(k.to)!)) n += 1
      })
    })
    return n
  }
  const settle = () => {
    for (let pass = 0; pass < PASSES; pass++) {
      let better = false
      for (const id of linked) {
        for (let row = 0; row < rows; row++) {
          const here = at.get(id)!
          const { y } = spot(here.x, row)
          if (y === here.y) continue
          const there = linked.find((o) => o !== id && at.get(o)!.x === here.x && at.get(o)!.y === y)
          const moved = there ? [id, there] : [id]
          const was = cost(moved)
          at.set(id, { x: here.x, y })
          if (there) at.set(there, here)
          if (cost(moved) < was - 1e-9) better = true
          else {
            at.set(id, here)
            if (there) at.set(there, { x: here.x, y })
          }
        }
      }
      if (!better) break
    }
  }
  let best: { cost: number; at: [string, At][] } | null = null
  for (let turn = 0; turn < (linked.length > TRIED ? 1 : rows); turn++) {
    start(turn)
    settle()
    const n = cost(linked)
    if (!best || n < best.cost - 1e-9) best = { cost: n, at: [...at] }
  }
  best?.at.forEach(([id, p]) => at.set(id, p))
  // No empty rows over the first type, the ones with no link right under the last.
  const ys = linked.map((id) => at.get(id)!.y)
  const top = ys.length ? Math.min(...ys) : 0
  for (const id of linked) at.set(id, { x: at.get(id)!.x, y: at.get(id)!.y - top })
  const under = ys.length ? Math.max(...ys) - top + 1 : 0
  loose.forEach((id, i) => at.set(id, { x: i % cols, y: under + Math.floor(i / cols) }))

  // Each word on its line, where it covers no type and no other word; the middle when there is no such place.
  const words: At[] = []
  const near = (a: At, b: At, w: number, h: number) => Math.abs(a.x - b.x) < w && Math.abs(a.y - b.y) < h
  for (const l of all) {
    const a = at.get(l.from)
    const b = at.get(l.to)
    if (!a || !b) {
      words.push({ x: 0, y: 0 })
      continue
    }
    const spots = ALONG.map((t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }))
    words.push(spots.find((s) => ids.every((id) => !near(s, at.get(id)!, BLOCK.w + WORD.w, BLOCK.h + WORD.h)) && words.every((w) => !near(s, w, 2 * WORD.w, 2 * WORD.h))) ?? spots.find((s) => words.every((w) => !near(s, w, 2 * WORD.w, 2 * WORD.h))) ?? spots[0])
  }
  const high = Math.max(1, under + Math.ceil(loose.length / cols))
  const part = (p: At): At => ({ x: (p.x + 0.5) / cols, y: (p.y + 0.5) / high })
  return { at: new Map([...at].map(([id, p]) => [id, part(p)])), words: words.map(part), cols, rows: high }
}
