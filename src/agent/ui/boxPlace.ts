// Where the agent's box stands (D-516): `home`, the middle of the foot of what's seen of the canvas; against the left or
// the right of it, along the whole edge; or left where it was let go (`free`). It never stands over the orb's corner, a
// docked column or a dock on the foot, so it is measured from the sheet's edges and the docks, and written as custom
// properties on the box (Agent.module.css). Grown to the whole window it is the stylesheet's alone.
import { useLayoutEffect, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { create } from 'zustand'
import { pressDrag } from '../../ui/foundation/dragPointer'
import { isPhone } from '../../ui/foundation/phone'
import { DRAG_PX } from '../../ui/foundation/feel'
import { DUR } from '../../ui/foundation/motionTokens'
import { onSheetEdges, sheetEdges } from '../../ui/foundation/sheet'
import { onPageValue, setPageValue } from '../../ui/foundation/pageValues'
import { isReducedMotion } from '../../state/motion'
import { tokenPx } from '../../styles/cssToken'
import { KEY, keepLocal, readLocal } from '../../state/local'
import { coverCanvas } from '../../views/workspace/canvas/viewStore'

export type Dock = 'home' | 'left' | 'right' | 'free'
const kept = readLocal(KEY.agentDock)
// `x`, `y`: let go anywhere else, its left and its foot from the window's (px); this tab's only. `over`: while it's
// dragged, the place it would stick to.
export const useBoxPlace = create<{ dock: Dock; x: number; y: number; over: Rect | null }>(() => ({ dock: kept === 'left' || kept === 'right' ? kept : 'home', x: 0, y: 0, over: null }))

type Rect = { left: number; width: number; top: number | null; bottom: number }
type Area = { x0: number; x1: number; W: number; H: number; gap: number; orb: number; foot: number }

// Closer than this to an edge of what's seen of the canvas (or to the middle of its foot) and it sticks there.
const NEAR_PX = 160 // tokens-ok: how near the pointer comes to an edge before the box is offered it, a feel in px
const HOME_PX = 260 // tokens-ok: how far from the foot's middle still counts as home, a feel in px
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)' // tokens-ok: --ease-out for the Web Animations API, which takes no var()

// The phone's bar at the window's foot (D-511) is under everything else there.
const bar = () => document.querySelector('[data-phone-bar]')?.getBoundingClientRect().height ?? 0
// On a phone there's one place for it, the foot over the bar: an edge would be the whole screen.
const dockNow = (): Dock => (isPhone() ? 'home' : useBoxPlace.getState().dock)

function area(): Area {
  const gap = tokenPx('--space-3')
  // A phone's column covers the canvas whole, and the box stands over it.
  const e = isPhone() ? { x0: 0, x1: 0 } : sheetEdges()
  return { x0: e.x0, x1: window.innerWidth - e.x1, W: window.innerWidth, H: window.innerHeight, gap, orb: tokenPx('--orb') + 2 * gap, foot: bar() }
}

// Every dock standing on a foot: the canvas's, a pane's, a page's (Docs').
const FOOT = '[role=toolbar][data-at=foot]'

// How far up from the window's foot something from `left` to `right` clears the docks standing there.
function lift(a: Area, left: number, right: number): number {
  const docks = [...document.querySelectorAll<HTMLElement>(FOOT)].map((d) => d.getBoundingClientRect()).filter((d) => d.width && d.bottom > a.H - a.foot - a.gap * 4 && d.left < right && d.right > left)
  return Math.max(a.foot, ...docks.map((d) => a.H - d.top))
}

// How far up from the window's foot the orb's corner reaches: the orb stands over the docks under it (`--orb-lift`).
const orbTop = (a: Area) => lift(a, a.x1 - a.orb, a.x1) + a.orb

function rectFor(dock: Dock, a: Area): Rect {
  const least = tokenPx('--size-sm')
  const wide = tokenPx('--agent-w')
  const room = a.x1 - a.x0
  if (dock === 'left' || dock === 'right') {
    const width = Math.min(tokenPx('--agent-side-w'), room - 2 * a.gap)
    const left = dock === 'left' ? a.x0 + a.gap : a.x1 - a.gap - width
    const up = lift(a, left, left + width) + a.gap
    return { left, width, top: a.gap, bottom: dock === 'right' ? Math.max(up, orbTop(a)) : up }
  }
  const lo = a.x0 + a.gap
  const beside = a.x1 - a.orb - lo
  // Beside the orb; with no room there (a phone, two columns open), over it, as wide as there is.
  const over = beside < least
  const width = over ? room - 2 * a.gap : Math.min(wide, beside)
  const left = over ? lo : Math.max(lo, Math.min(a.x1 - a.orb - width, a.x0 + room / 2 - width / 2))
  const up = lift(a, left, left + width) + a.gap
  const home = { left, width, top: null, bottom: over ? Math.max(up, orbTop(a)) : up }
  if (dock === 'home') return home
  const { x, y } = useBoxPlace.getState()
  const bottom = Math.max(a.foot + a.gap, Math.min(a.H - a.gap - least, y))
  // Low enough to reach the orb's corner, it stops beside it.
  const right = bottom < orbTop(a) && !over ? a.x1 - a.orb : a.x1 - a.gap
  return { ...home, left: Math.max(lo, Math.min(right - width, x)), bottom: over ? Math.max(bottom, orbTop(a)) : bottom }
}

function write(el: HTMLElement, dock: Dock, r: Rect, a: Area) {
  el.dataset.dock = dock
  const px = (name: string, v: number) => el.style.setProperty(name, `${Math.round(v)}px`)
  px('--box-left', r.left)
  px('--box-w', r.width)
  px('--box-foot', r.bottom)
  if (r.top === null) el.style.removeProperty('--box-top')
  else px('--box-top', r.top)
  px('--box-max', a.H - r.bottom - a.gap)
}

// How much of the canvas the box takes where it's stuck; let go anywhere else, it's in nobody's way but where it is.
function covers(el: HTMLElement | null) {
  const none = { foot: 0, left: 0, right: 0 }
  if (!el) return none
  const dock = dockNow()
  const at = el.offsetHeight
  const a = area()
  const r = rectFor(dock, a)
  if (dock === 'home') return { ...none, foot: r.bottom + at }
  return dock === 'free' ? none : { ...none, [dock]: r.width + a.gap }
}

// Keeps the box and the orb in place while columns, docks, the window and the interface's size change.
export function useBoxPlaced(box: RefObject<HTMLElement | null>, orb: RefObject<HTMLElement | null>, state: 'closed' | 'box' | 'full') {
  useLayoutEffect(() => {
    let frame = 0
    const fit = () => {
      frame = 0
      const a = area()
      const el = box.current
      const dock = dockNow()
      if (el && state === 'box') write(el, dock, rectFor(dock, a), a)
      // The orb over a dock as wide as the window (a narrow one).
      const o = orb.current
      if (o) o.style.setProperty('--orb-lift', `${Math.round(state === 'full' ? a.foot : lift(a, a.x1 - a.orb, a.x1))}px`)
      // What stands in the middle of the foot for a moment (the toast) comes over the box.
      const home = state === 'box' && dock === 'home'
      setPageValue('--agent-over', home && el ? `${Math.round(el.offsetHeight + rectFor('home', a).bottom)}px` : '0px')
    }
    const later = () => void (frame ||= requestAnimationFrame(fit)) // kit-ok: once, after what changed is laid out; no loop
    // What opens and closes (panels, panes, docks) changes the page's elements.
    const seen = new MutationObserver(later)
    seen.observe(document.body, { childList: true, subtree: true })
    const grown = new ResizeObserver(later)
    if (box.current) grown.observe(box.current)
    const offs = [onPageValue(later), onSheetEdges(later), useBoxPlace.subscribe(later), coverCanvas(() => covers(state === 'box' ? box.current : null))]
    window.addEventListener('resize', later)
    // A dock travels with the sheet (D-387): where it ends up is known when its move ends.
    const moved = (e: TransitionEvent) => void ((e.target as Element).matches?.(FOOT) && later())
    document.addEventListener('transitionend', moved, true)
    fit()
    return () => {
      seen.disconnect()
      grown.disconnect()
      for (const off of offs) off()
      window.removeEventListener('resize', later)
      document.removeEventListener('transitionend', moved, true)
      if (frame) cancelAnimationFrame(frame)
      setPageValue('--agent-over', '0px')
    }
  }, [box, orb, state])
}

// Placed anew at once (no slide of its own), then seen travelling there from where it was.
function settle(el: HTMLElement, dock: Dock) {
  const was = el.getBoundingClientRect()
  const a = area()
  el.dataset.moving = ''
  write(el, dock, rectFor(dock, a), a)
  const now = el.getBoundingClientRect()
  if (!isReducedMotion())
    el.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` }, { transform: 'none' }], { duration: DUR.med, easing: EASE })
  delete el.dataset.moving
}

export function dockBox(el: HTMLElement, dock: Dock) {
  if (isPhone()) return
  keepLocal(KEY.agentDock, dock === 'left' || dock === 'right' ? dock : null)
  useBoxPlace.setState({ dock, over: null })
  settle(el, dock)
}

// Dragged by its head. It leaves where it's docked only once it's really dragged, its head staying under the pointer;
// near an edge the place it would take is shown first (`over`).
export const onControl = (t: EventTarget) => !!(t as Element).closest('button, a, input, [role=combobox]')
export function dragBox(e: ReactPointerEvent<HTMLElement>, el: HTMLElement) {
  if (e.button !== 0 || isPhone() || onControl(e.target)) return
  e.preventDefault()
  const at = el.getBoundingClientRect()
  const [x0, y0] = [e.clientX, e.clientY]
  const across = (x0 - at.left) / at.width
  const down = y0 - at.top
  let on = false
  let to: Dock | null = null
  const near = (x: number, y: number, a: Area): Dock | null => {
    if (y > a.H - a.foot - NEAR_PX && Math.abs(x - (a.x0 + a.x1) / 2) < HOME_PX) return 'home'
    if (x > a.x1 - NEAR_PX) return 'right'
    return x < a.x0 + NEAR_PX ? 'left' : null
  }
  pressDrag(
    (ev) => {
      if (!on && Math.hypot(ev.clientX - x0, ev.clientY - y0) < DRAG_PX) return
      const a = area()
      if (!on) {
        on = true
        el.dataset.moving = ''
        useBoxPlace.setState({ dock: 'free' })
        write(el, 'free', rectFor('free', a), a)
      }
      const width = rectFor('home', a).width
      const top = Math.max(a.gap, ev.clientY - down)
      useBoxPlace.setState({ x: ev.clientX - across * width, y: a.H - top - el.offsetHeight })
      write(el, 'free', rectFor('free', a), a)
      const next = near(ev.clientX, ev.clientY, a)
      if (next === to) return
      to = next
      useBoxPlace.setState({ over: to && rectFor(to, a) })
    },
    (ev) => {
      if (!on) return
      delete el.dataset.moving
      if (to && ev.type !== 'pointercancel') dockBox(el, to)
      else {
        // Off the edge it was kept on.
        keepLocal(KEY.agentDock, null)
        useBoxPlace.setState({ over: null })
      }
    },
  )
}

// The box growing into the whole window from where it stood, and coming back.
export function grow(el: HTMLElement, from: DOMRect | null) {
  if (isReducedMotion() || !from) return
  const r = el.getBoundingClientRect()
  const inset = `inset(${from.top - r.top}px ${r.right - from.right}px ${r.bottom - from.bottom}px ${from.left - r.left}px)`
  el.animate([{ clipPath: inset }, { clipPath: 'inset(0px 0px 0px 0px)' }], { duration: DUR.slow, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' }) // tokens-ok: --ease-in-out for the Web Animations API, which takes no var()
}
export function shrink(el: HTMLElement) {
  if (isReducedMotion()) return
  el.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: DUR.cells, easing: EASE }) // tokens-ok: how far it rises, for the Web Animations API, which takes no var()
}
