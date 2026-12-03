// The ink (D-185, D-457): what a plane going into focus and a place becoming the page spread over the screen with.
import { CELL_PX, cellHash, cellsPath } from './cellReveal'
import { tween } from './motion'

// How much the cells' order is left to chance: the rest is their distance from where it spreads from.
export const RAGGED = 0.18

// The ink: the layer cut to the cells it has reached. A cell's moment is its distance from the box it spreads from (`at`, in the layer's px; 0 inside it), plus
// a little chance (`ragged`, 1 = chance alone); going out runs it backwards. Cells sit on the layer's own 9 px grid.
export function ink(el: HTMLElement, at: { x: number; y: number; w: number; h: number }, way: 'in' | 'out', ms: number, ragged: number, done: () => void) {
  const w = el.clientWidth
  const h = el.clientHeight
  const cols = Math.ceil(w / CELL_PX)
  const rows = Math.ceil(h / CELL_PX)
  const [l, t, r, b] = [at.x, at.y, at.x + at.w, at.y + at.h]
  const far = Math.hypot(Math.max(l, w - r, 1), Math.max(t, h - b, 1))
  // Each cell's moment, worked out once.
  const when = new Float32Array(cols * rows)
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const cx = x * CELL_PX + CELL_PX / 2
      const cy = y * CELL_PX + CELL_PX / 2
      const dx = Math.max(l - cx, 0, cx - r)
      const dy = Math.max(t - cy, 0, cy - b)
      when[y * cols + x] = dx === 0 && dy === 0 ? -1 : (Math.hypot(dx, dy) / far) * (1 - ragged) + cellHash(x, y) * ragged
    }
  const cut = (k: number) => {
    const path = cellsPath(w, h, 0, 0, cols, rows, (x, y) => when[y * cols + x] <= k)
    el.style.clipPath = path ? `path('${path}')` : 'inset(50%)'
  }
  cut(way === 'in' ? 0 : 1)
  return tween(ms, (k) => cut(way === 'in' ? k : 1 - k), {
    onDone: () => {
      // Arrived: the whole screen, held by its CSS from here (resizes and all).
      if (way === 'in') el.style.clipPath = ''
      done()
    },
  })
}
