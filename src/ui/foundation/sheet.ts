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
import { useLayoutEffect, useRef, type RefObject } from 'react'
import { isReducedMotion } from '../../state/motion'
import { DUR } from './motionTokens'
import { forgetTokens, tokenPx } from '../../styles/cssToken'
import { setPageValue } from './pageValues'
import styles from './Sheet.module.css'

type Side = 'right' | 'left'

// Each docked column by its side, and what closes it when it gives way to one opened on the other side.
const columns = new Map<HTMLElement, { side: Side; way: { current?: () => void }; level: boolean }>()
let rails = 0
let spines = 0
let layers: HTMLElement[] | null = null
// Kept while the sheet travels home: the tools it drew back off are still there.
let cut = 0
// Where the sheet's left and right edges are now, from the window's (0 with no column), and who hears them change: the
// canvas keeps its middle in the sheet's (D-435), the agent's box stands in it (D-516).
type Edges = { x0: number; x1: number }
let edges: Edges = { x0: 0, x1: 0 }
const heard = new Set<(e: Edges) => void>()
export function onSheetEdges(fn: (e: Edges) => void) {
  heard.add(fn)
  return () => void heard.delete(fn)
}
export const sheetEdges = () => edges
// What rides the sheet by a CSS transition of its transform (the canvas, D-435) says so. A move in script inside it (a
// view gliding) falls behind that transition whenever the page is busy, as a CSS transition runs on in the
// compositor: the two then go opposite ways by turns. So such a move takes the ride: the transition stops, the rider
// is held where it was by its `translate` (its transform already where it goes), and the move lets that go frame by
// frame on its own curve, `hold(k)` from 0 to 1, in the frames it moves in, so the two always go together
// (openedMiddle.ts). Null when the rider isn't on its way anywhere.
let rider: HTMLElement | null = null
let owed = 0
let letGo: ReturnType<typeof setTimeout> | undefined
export const rideSheet = (el: HTMLElement | null) => void (rider = el)
const shiftOf = (el: HTMLElement) => new DOMMatrix(getComputedStyle(el).transform).m41
export function takeTheRide(ms: number): ((k: number) => void) | null {
  const el = rider
  if (!el) return null
  const now = shiftOf(el)
  el.style.transition = 'none'
  const from = owed + now - shiftOf(el)
  el.style.transition = ''
  if (!from) return null
  clearTimeout(letGo)
  const hold = (k: number) => {
    owed = Math.round(from * (1 - k))
    el.style.translate = owed ? `${owed}px` : ''
  }
  hold(0)
  // Stopped halfway (a hand on the canvas, another glide that doesn't take it): what is left goes at once.
  letGo = setTimeout(() => hold(1), ms + DUR.fast)
  return hold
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
  // A level column on the right (D-534: a media piece beside the canvas) has no shadow cast on it.
  let level = false
  for (const [el, { side, level: flat }] of columns) {
    if (side === 'right' && flat) level = true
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
  setPageValue('--sheet-rim-right', level ? '0px' : '-100vmax')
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

// Less canvas left between a left and a right column than a panel is wide (a narrow window): the column on the other
// side gives way to the one just opened, if it may (the user, 2026-12-22: "dar pencerede ilk sütun kapansın").
function makeRoom(side: Side) {
  if (window.innerWidth - edges.x0 - edges.x1 >= tokenPx('--panel-w')) return
  for (const c of columns.values()) if (c.side !== side && c.way.current) queueMicrotask(c.way.current)
}

// A docked column is on the ground while `present` (false as soon as it starts leaving, so the sheet comes back as it
// breaks apart, not after). `givesWay`: how it closes when one opened on the other side leaves too little canvas.
// `level`: the canvas beside it casts no shadow on it (D-534).
export function useSheetColumn(ref: RefObject<HTMLElement | null>, side: Side, present = true, givesWay?: () => void, level = false) {
  const way = useRef(givesWay)
  way.current = givesWay
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !present) return
    columns.set(el, { side, way, level })
    watch?.observe(el)
    measure()
    makeRoom(side)
    return () => {
      columns.delete(el)
      watch?.unobserve(el)
      measure()
    }
  }, [ref, side, present, level])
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
