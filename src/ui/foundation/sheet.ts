// The main screen as a sheet (D-387; flat, D-516, docs/specs/panels.md): a column docked to an edge (EdgeColumn) lies on
// the ground under the screen, and while one is there the screen draws back from it, square and flush with the window's
// top and foot, its shadow on the column. The columns say
// they're there (`useSheetColumn`); this measures them, keeps the two layers that draw the sheet (Sheet.module.css)
// and tells what rides the sheet how far it has moved, as custom properties on every `[data-sheet]` element (below):
//   --sheet-x0, --sheet-x1   how far the sheet's left and right edges are from the window's: a column's reach on
//                            its side; on a side with none, the rail if the HUD has one there (below), else 0
//   --sheet-rail             the rail's width while it shows, else 0
//   --sheet-cut              where the ground's paint starts from the window's left: the rail's width while the HUD's
//                            tools stand on it, so the ground never passes over them as the sheet travels
// The rail (D-389): the HUD's tools on the left edge stay where they are, and while a column is docked the sheet draws
// back off them too, so they're left on the ground beside it (`useSheetRail`, the HUD's).
// The workspace's spine (D-496, `useSheetSpine`) is a rail that is always there: the sheet's left edge is its width
// even with no column, so the canvas keeps its middle in what's left of the window (D-435) and nothing lands under it.
// The layers outlive the columns: when the last one leaves, the sheet still has to travel back.
// Who reads them says so with `data-sheet`, and they are a rule for those, never on the root (pageValues.ts).
import { useLayoutEffect, type RefObject } from 'react'
import { isReducedMotion } from '../../state/motion'
import { DUR, easeOut } from './motionTokens'
import { forgetTokens, tokenPx } from '../../styles/cssToken'
import { setPageValue } from './pageValues'
import styles from './Sheet.module.css'

type Side = 'right' | 'left'

const columns = new Map<HTMLElement, Side>()
let rails = 0
let spines = 0
let layers: HTMLElement[] | null = null
// Kept while the sheet travels home: the tools it drew back off are still there.
let cut = 0
// Where the sheet's left and right edges are now, from the window's (0 with no column), and who hears them change: the
// canvas keeps its middle in the sheet's (D-435), the agent's box stands in it (D-516).
type Edges = { x0: number; x1: number }
let edges: Edges = { x0: 0, x1: 0 }
// When they last changed: the sheet and what rides it travel there in DUR.slow on `--ease-out` (Sheet.module.css).
let movedAt = -Infinity
const heard = new Set<(e: Edges) => void>()
export function onSheetEdges(fn: (e: Edges) => void) {
  heard.add(fn)
  return () => void heard.delete(fn)
}
export const sheetEdges = () => edges
// How long the sheet still travels, in ms (0 at rest): what moves with it then keeps to its curve, so the two together
// go one way (openedMiddle.ts).
export const sheetTravelLeft = () => (isReducedMotion() ? 0 : Math.max(0, DUR.slow - (performance.now() - movedAt)))
// What rides the sheet by a CSS transition of its transform (the canvas, D-435) says so, and how far that transition
// has gone, eased, is read from it frame by frame: a move in script then keeps to the very frames the page draws
// (null while it isn't moving).
let rider: HTMLElement | null = null
export const rideSheet = (el: HTMLElement | null) => void (rider = el)
export function sheetProgress(): number | null {
  const a = rider?.getAnimations().find((x) => (x as CSSTransition).transitionProperty === 'transform')
  const k = a?.effect?.getComputedTiming().progress
  return typeof k === 'number' ? k : null
}
// An ease that keeps to the sheet: its progress while it moves, `easeOut` on time (the sheet's own curve) before its
// transition starts and after it ends, never back.
export function withTheSheet(): (p: number) => number {
  let last = 0
  return (p) => (p >= 1 ? 1 : (last = Math.max(last, sheetProgress() ?? easeOut(p))))
}

function make(): HTMLElement[] {
  const ground = document.createElement('div')
  const hole = document.createElement('div')
  const rim = document.createElement('div')
  ground.className = styles.ground
  hole.className = styles.hole
  rim.className = styles.rim
  ground.append(hole)
  for (const el of [ground, rim]) el.setAttribute('aria-hidden', 'true')
  for (const el of [ground, hole, rim]) el.setAttribute('data-sheet', '')
  // The ground first in the page: a column of its layer, portalled in after it, is over it.
  document.body.prepend(ground)
  document.body.append(rim)
  return [ground, hole, rim]
}

function measure() {
  let right = 0
  let left = 0
  // A column on the left that starts past the rail stands beside the HUD's tools (the threads' list, D-393); one from
  // the window's edge covers them, as it always did.
  const railW = tokenPx('--sheet-rail-w')
  let covered = false
  for (const [el, side] of columns) {
    const r = el.getBoundingClientRect()
    if (side === 'right') right = Math.max(right, window.innerWidth - r.left)
    else {
      left = Math.max(left, r.right)
      if (r.left < railW) covered = true
    }
  }
  const open = columns.size > 0
  const rail = open && rails > 0 && !covered ? railW : 0
  if (open) cut = rail
  else if (!layers?.[0].hasAttribute('data-open')) cut = rails > 0 ? railW : 0
  // The spine's width, kept clear with no column too.
  const base = spines > 0 ? railW : 0
  if (!open && !layers) {
    // Known before the first column: the layers are made with the cut where it will be.
    setPageValue('--sheet-cut', `${cut}px`)
    setPageValue('--sheet-x0', `${base}px`)
    tell({ x0: base, x1: 0 })
    return
  }
  // Made before the first move is written, and laid out once at rest: made in the same step they'd start where they
  // end, and the sheet would jump there while everything on it travels.
  if (!layers) {
    layers = make()
    void layers[0].offsetWidth
  }
  const x0 = left || rail || (open ? 0 : base)
  const x1 = right
  setPageValue('--sheet-x0', `${x0}px`)
  setPageValue('--sheet-x1', `${x1}px`)
  tell({ x0, x1 })
  setPageValue('--sheet-rail', `${rail}px`)
  setPageValue('--sheet-cut', `${cut}px`)
  railGround(rail > 0)
  for (const el of layers) {
    el.toggleAttribute('data-reduced', isReducedMotion())
    el.toggleAttribute('data-open', open)
  }
}

function tell(e: Edges) {
  if (e.x0 === edges.x0 && e.x1 === edges.x1) return
  edges = e
  movedAt = performance.now()
  for (const fn of heard) fn(edges)
}

// While the HUD's tools stand on the ground they read its colours (`data-rail-ground` on the root, tokens.css, D-421):
// at once as the sheet leaves them, and back only once it has come home over them.
let railTimer: ReturnType<typeof setTimeout> | undefined
function railGround(on: boolean) {
  clearTimeout(railTimer)
  const root = document.documentElement
  if (on || isReducedMotion()) root.toggleAttribute('data-rail-ground', on)
  else railTimer = setTimeout(() => root.removeAttribute('data-rail-ground'), DUR.slow)
}

const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
if (typeof window !== 'undefined') window.addEventListener('resize', measure)
// The spine folding or opening (`data-spine`, D-496) changes the rail's width.
if (typeof MutationObserver !== 'undefined')
  new MutationObserver((changes) => {
    if (changes.some((c) => c.attributeName === 'data-spine')) forgetTokens()
    if (columns.size || spines) measure()
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-spine'] })

// A docked column is on the ground while `present` (false as soon as it starts leaving, so the sheet comes back as it
// breaks apart, not after).
export function useSheetColumn(ref: RefObject<HTMLElement | null>, side: Side, present = true) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !present) return
    columns.set(el, side)
    watch?.observe(el)
    measure()
    return () => {
      columns.delete(el)
      watch?.unobserve(el)
      measure()
    }
  }, [ref, side, present])
}

// The workspace's spine (D-496): a rail that is always there, its width the sheet's left edge even with no column.
export function useSheetSpine(on = true) {
  useLayoutEffect(() => {
    if (!on) return
    // Its width was read before the root said wide or narrow (`data-spine`): read it again.
    forgetTokens()
    rails++
    spines++
    measure()
    return () => {
      rails--
      spines--
      measure()
    }
  }, [on])
}
