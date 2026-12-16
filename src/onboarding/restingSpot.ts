// Where the resting lesson chip goes (Resting.tsx): beside the thing, on a side it fits whole in.
export type Box = { left: number; top: number; right: number; bottom: number }

// Where the chip goes for a thing at `r`, the pointer at `p`, inside `area`: above, below, right or left of the thing,
// the first of those it fits whole in (above first, lined up with the thing's near edge); when none fits (a big piece,
// a thing against the edges), inside the thing beside the pointer, towards the corner with the most room, so it
// never covers the pointer. `gap` between them; `w`, `h` the chip's size.
export function restingSpot(r: Box, p: readonly [number, number], chip: { w: number; h: number }, area: Box, gap: number): { x: number; y: number } {
  const { w, h } = chip
  const clampX = (x: number) => Math.max(area.left, Math.min(x, area.right - w))
  const clampY = (y: number) => Math.max(area.top, Math.min(y, area.bottom - h))
  const roomX = area.right - area.left >= w
  const roomY = area.bottom - area.top >= h
  // Each side: whether it fits, and where.
  const sides = [
    { fits: r.top - gap - h >= area.top && roomX, x: clampX(r.left), y: r.top - gap - h },
    { fits: r.bottom + gap + h <= area.bottom && roomX, x: clampX(r.left), y: r.bottom + gap },
    { fits: r.right + gap + w <= area.right && roomY, x: r.right + gap, y: clampY(r.top) },
    { fits: r.left - gap - w >= area.left && roomY, x: r.left - gap - w, y: clampY(r.top) },
  ]
  const side = sides.find((s) => s.fits)
  if (side) return { x: side.x, y: side.y }
  // Beside the pointer, on the side of it with more room each way.
  const [px, py] = p
  const x = area.right - px >= px - area.left ? px + gap : px - gap - w
  const y = area.bottom - py >= py - area.top ? py + gap : py - gap - h
  return { x: clampX(x), y: clampY(y) }
}
