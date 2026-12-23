// Where the agent stands (D-535, docs/specs/agent-live.md §2): its orb and, beside it, its panel or the line it says.
// By the cards it's asked about, at the spot that was double-clicked, or at home: the corner, or wherever the person put
// it. It follows what it stands by as the canvas moves, on a spring; it gives way (tucks down) while the canvas is
// panned, and with nothing to do goes for a walk. One loop writes their transforms while anything moves, nothing else.
import { useEffect, useLayoutEffect, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { create } from 'zustand'
import { pressDrag, swallowClick } from '../../ui/foundation/dragPointer'
import { DRAG_PX } from '../../ui/foundation/feel'
import { DUR } from '../../ui/foundation/motionTokens'
import { onPageValue, setPageValue } from '../../ui/foundation/pageValues'
import { isPhone } from '../../ui/foundation/phone'
import { onSheetEdges, sheetEdges } from '../../ui/foundation/sheet'
import { springAtRest, springLoop, stepSpring, type Point, type Spring } from '../../ui/foundation/spring'
import { isReducedMotion } from '../../state/motion'
import { KEY, keepLocal, readLocal } from '../../state/local'
import { tokenPx } from '../../styles/cssToken'
import { camOf, coverCanvas, useCanvasView } from '../../views/workspace/canvas/viewStore'
import { selectedIds } from '../../views/workspace/canvas/selection'
import { CANVAS } from '../../model/labels'
import { agentActions, useAgent } from './agentStore'
import { pairAt, roundBoxes, type Box, type Room, type Way } from './pairPlace'

// `home`: how far the orb stands from its corner. `over`: the cards it would be asked about if let go now.
const kept = (readLocal(KEY.agentHome) ?? '').split(',').map(Number)
export const useAgentPlace = create<{ home: Point; held: Point | null; over: string[]; walk: number }>(() => ({ home: kept.length === 2 && kept.every(Number.isFinite) ? { x: kept[0], y: kept[1] } : { x: 0, y: 0 }, held: null, over: [], walk: 0 }))
const place = () => useAgentPlace.getState()

// tokens-ok: the orb's feel: how hard it is pulled and held back, free and in the hand
const FREE = [62, 12.6] as const
const HAND = [420, 34] as const
const PANEL = [150, 24] as const
const HOP_AT = 70 // tokens-ok: a way longer than this is hopped, px
const HOP_MS = DUR.slow - DUR.fast
const CORNER = 120 // tokens-ok: let go this near its corner it goes home, px
const STILL_MS = 45_000
const WALK_MS = 14_000

const FOOT = '[role=toolbar][data-at=foot]'
const barH = () => document.querySelector('[data-phone-bar]')?.getBoundingClientRect().height ?? 0

function roomNow(gap: number): Room {
  // A phone's column covers the canvas whole, and the agent stands over it.
  const e = isPhone() || useAgent.getState().mode === 'full' ? { x0: 0, x1: 0 } : sheetEdges()
  return { l: e.x0 + gap, r: window.innerWidth - e.x1 - gap, t: gap, b: window.innerHeight - barH() - gap }
}
// How far down something from `left` to `right` may reach, over the docks standing on the foot there.
function clearOfDocks(room: Room, left: number, right: number, gap: number) {
  const docks = [...document.querySelectorAll<HTMLElement>(FOOT)].map((d) => d.getBoundingClientRect()).filter((d) => d.width && d.bottom > room.b - gap * 3 && d.left < right && d.right > left)
  return Math.min(room.b, ...docks.map((d) => d.top - gap))
}

const shown = (r: DOMRect) => r.width > 0 && r.height > 0
const boxOf = (r: DOMRect): Box => ({ x: r.left, y: r.top, w: r.width, h: r.height })
// A card where it's drawn: the last one, since a focus draws over the canvas's picture.
function cardBox(id: string): Box | null {
  const all = document.querySelectorAll(`[data-app] [data-target="card:${CSS.escape(id)}"]`)
  for (let i = all.length - 1; i >= 0; i--) {
    const r = all[i].getBoundingClientRect()
    if (shown(r)) return boxOf(r)
  }
  return null
}
// Whether a card is really what is seen where it is (a focus may be drawn over it).
function onTop(id: string, b: Box) {
  const hit = document.elementsFromPoint(b.x + b.w / 2, b.y + b.h / 2).find((e) => !e.closest('[data-agent-layer]'))
  if (!hit) return false
  const all = document.querySelectorAll(`[data-app] [data-target="card:${CSS.escape(id)}"]`)
  return [...all].some((c) => c.contains(hit) || hit.contains(c))
}
function spotBox(): Box | null {
  const { by } = useAgent.getState()
  if (!by || !('spot' in by)) return null
  const { space, x, y } = by.spot
  const { size, planeCam } = useCanvasView.getState()
  const focus = document.querySelector('[data-focused-plane]')
  if (space === CANVAS) {
    const el = document.querySelector('[data-canvas]')?.getBoundingClientRect()
    const wid = useAgent.getState().wid
    if (!el || !wid || focus) return null
    const c = camOf(wid)
    return { x: el.left + size.w / 2 + c.x + x * c.zoom, y: el.top + size.h / 2 + c.y + y * c.zoom, w: 1, h: 1 }
  }
  if (!planeCam || focus?.getAttribute('data-focused-plane') !== space) return null
  const r = focus.getBoundingClientRect()
  return { x: r.left + planeCam.ox + x * planeCam.zoom, y: r.top + planeCam.oy + y * planeCam.zoom, w: 1, h: 1 }
}
function targetNow(): Box | null {
  const { by, mode } = useAgent.getState()
  if (!by || mode !== 'box' || isPhone()) return null
  if ('spot' in by) return spotBox()
  return roundBoxes(by.cards.map(cardBox).filter((b) => !!b))
}

let loop: ReturnType<typeof springLoop> | null = null

type Refs = { layer: RefObject<HTMLElement | null>; orb: RefObject<HTMLElement | null>; beside: RefObject<HTMLElement | null> }

export function useAgentPlaced({ layer, orb, beside }: Refs) {
  useLayoutEffect(() => {
    let at: Spring | null = null
    let side: Spring | null = null
    let goalWas: Point | null = null
    let hop = { t0: -1, far: 0 }
    let way: Way | null = null
    let was: Element | null = null
    // What it covers of the canvas for what glides into view.
    let cover = { foot: 0, left: 0, right: 0 }

    const frame = (dt: number, now: number) => {
      const el = orb.current
      if (!el) return false
      const gap = tokenPx('--space-3')
      const size = tokenPx('--orb')
      const { mode, by } = useAgent.getState()
      const { home, held, walk } = place()
      const phone = isPhone()
      const room = roomNow(gap)
      const target = held ? null : targetNow()
      const box = beside.current?.firstElementChild as HTMLElement | null
      // No wider than there is room for, and no higher than leaves the orb its place where they stand one over the other.
      if (box) {
        const wide = room.r - room.l
        const fit = `${Math.floor(wide)}px`
        const stacked = phone || wide < size + gap + box.offsetWidth
        if (stacked && !phone) room.b = clearOfDocks(room, room.l, room.r, gap)
        // On a phone, what it has put down is looked at over it: half the screen is the canvas's.
        const free = phone && useAgent.getState().chat.wf.phase === 'previewing' ? (room.b - room.t) / 2 : stacked ? size + gap : 0
        const high = `${Math.floor(room.b - room.t - free)}px`
        if (box.style.maxWidth !== fit) box.style.maxWidth = fit
        if (box.style.maxHeight !== high) box.style.maxHeight = high
      }
      const panel = box ? { w: box.offsetWidth, h: box.offsetHeight } : { w: 0, h: 0 }
      const corner = { x: room.r - size, y: clearOfDocks(room, room.r - size, room.r, gap) - size }
      const rest = phone ? corner : { x: Math.min(room.r - size, Math.max(room.l, corner.x + home.x + walk)), y: Math.max(room.t, corner.y + home.y) }

      let goal: Point
      let panelTo: Point
      const seat = mode === 'full' ? document.querySelector('[data-agent-seat]')?.getBoundingClientRect() : null
      if (seat?.width) {
        goal = { x: seat.left, y: seat.top }
        panelTo = { x: 0, y: 0 }
      } else if (phone && box) {
        // Its panel at the foot over the bar, itself on top of it.
        panelTo = { x: (window.innerWidth - panel.w) / 2, y: room.b - panel.h }
        goal = { x: corner.x, y: Math.max(room.t, panelTo.y - gap / 2 - size) }
      } else {
        const avoid = target ? [...document.querySelectorAll('[data-app] [data-preview="added"][data-target^="card:"]')].map((e) => boxOf(e.getBoundingClientRect())).slice(0, 40) : [] // tokens-ok: more than fit round one card
        const p = pairAt({ target, home: rest, panel: box ? panel : { w: 0, h: 0 }, orb: size, room, gap, keep: way, avoid })
        way = p.way
        goal = p.orb
        panelTo = p.panel
        if (!target && box) panelTo = { ...panelTo, y: Math.max(room.t, Math.min(panelTo.y, clearOfDocks(room, panelTo.x, panelTo.x + panel.w, gap) - panel.h)) }
      }
      if (held) goal = { x: held.x - size / 2, y: held.y - size / 2 }
      // The canvas is moved by hand: down, only its face over the edge.
      const tucked = !held && mode === 'closed' && !phone && !!document.querySelector('[data-panning]')
      if (tucked) goal = { ...goal, y: window.innerHeight - size * 0.45 }
      el.toggleAttribute('data-tucked', tucked)

      const still = isReducedMotion()
      if (!at || still) at = { ...goal, vx: 0, vy: 0 }
      if (goalWas && !held && !still && Math.hypot(goal.x - goalWas.x, goal.y - goalWas.y) > HOP_AT) hop = { t0: now, far: Math.hypot(goal.x - at.x, goal.y - at.y) }
      goalWas = goal
      const [k, c] = held ? HAND : FREE
      at = stepSpring(at, goal, dt, k, c)
      // A window made narrower takes it along at once: never out of it while it springs back.
      if (!held) at.x = Math.min(at.x, window.innerWidth - size)
      const t = hop.t0 < 0 ? 1 : (now - hop.t0) / HOP_MS
      const up = t < 1 ? Math.sin(Math.PI * t) * Math.min(HOP_AT, hop.far * 0.16) : 0
      // Stretched along its way as it hurries.
      const speed = Math.hypot(at.vx, at.vy)
      const stretch = still ? 0 : Math.min(0.14, speed / 7000)
      const turn = Math.atan2(at.vy, at.vx)
      el.style.transform = `translate(${at.x}px, ${at.y - up}px)`
      el.style.setProperty('--ball', stretch > 0.01 ? `rotate(${turn}rad) scale(${1 + stretch}, ${1 - stretch}) rotate(${-turn}rad)` : 'none')
      el.style.setProperty('--up', `${up}px`)
      el.dataset.side = at.x + size / 2 > window.innerWidth / 2 ? 'left' : 'right'

      const b = beside.current
      if (b && box) {
        // New beside it: there at once, coming out of the orb (its own entrance).
        if (was !== box || !side || still) side = { ...panelTo, vx: 0, vy: 0 }
        side = stepSpring(side, panelTo, dt, ...PANEL)
        b.style.transform = `translate(${side.x}px, ${side.y}px)`
        const toOrb = goal.x + size / 2 < panelTo.x ? '0%' : goal.x > panelTo.x + panel.w ? '100%' : `${goal.x + size / 2 - panelTo.x}px`
        box.style.transformOrigin = `${toOrb} ${Math.max(0, Math.min(panel.h, goal.y + size / 2 - panelTo.y))}px`
      } else side = null
      was = box

      // What stands on things of the canvas (an answer's numbers, a finding).
      const layers = layer.current
      if (layers)
        for (const pin of layers.querySelectorAll<HTMLElement>('[data-pin]')) {
          const r = cardBox(pin.dataset.pin!)
          const seen = !!r && mode !== 'full' && r.x < room.r && r.x + r.w > room.l && r.y < room.b && r.y + r.h > 0 && (pin.dataset.pinSeen === undefined || (r.w > size && r.x + r.w < room.r && onTop(pin.dataset.pin!, r)))
          pin.style.visibility = seen ? '' : 'hidden'
          if (r) pin.style.transform = pin.dataset.pinAt === 'end' ? `translate(${r.x + r.w}px, ${r.y}px)` : `translate(${r.x}px, ${r.y}px)`
        }
      const mark = layers?.querySelector<HTMLElement>('[data-spot]')
      if (mark && target && by && 'spot' in by) mark.style.transform = `translate(${target.x}px, ${target.y}px)`

      const atHome = mode === 'box' && !!box && !target
      cover = !atHome ? { foot: 0, left: 0, right: 0 } : phone ? { foot: window.innerHeight - goal.y, left: 0, right: 0 } : panelTo.x + panel.w / 2 > (room.l + room.r) / 2 ? { foot: 0, left: 0, right: room.r - Math.min(panelTo.x, goal.x) } : { foot: 0, left: Math.max(panelTo.x + panel.w, goal.x + size) - room.l, right: 0 }
      setPageValue('--agent-over', phone && atHome ? `${Math.round(window.innerHeight - goal.y)}px` : '0px')
      return !springAtRest(at, goal) || t < 1 || (!!side && !springAtRest(side, panelTo)) || !!held
    }

    loop = springLoop(frame)
    const kick = loop.kick
    const seen = new MutationObserver(kick)
    seen.observe(document.body, { childList: true, subtree: true })
    const grown = new ResizeObserver(kick)
    if (beside.current) grown.observe(beside.current)
    const offs = [onPageValue(kick), onSheetEdges(kick), useCanvasView.subscribe(kick), useAgentPlace.subscribe(kick), useAgent.subscribe((s, w) => void ((s.mode !== w.mode || s.by !== w.by || s.about !== w.about || s.watch !== w.watch || s.chat.wf !== w.chat.wf) && kick())), coverCanvas(() => cover)]
    for (const on of ['resize', 'pointerup'] as const) window.addEventListener(on, kick)
    document.addEventListener('transitionend', kick, true)
    const first = requestAnimationFrame((t) => (frame(0, t), kick()))
    return () => {
      cancelAnimationFrame(first)
      loop?.stop()
      loop = null
      seen.disconnect()
      grown.disconnect()
      for (const off of offs) off()
      for (const on of ['resize', 'pointerup'] as const) window.removeEventListener(on, kick)
      document.removeEventListener('transitionend', kick, true)
      setPageValue('--agent-over', '0px')
    }
  }, [layer, orb, beside])
}

// Left alone it walks a little way along the foot and comes back (never on a phone, never with less motion).
export function useStroll(idle: boolean) {
  useEffect(() => {
    if (!idle || isReducedMotion() || isPhone()) return
    let t: ReturnType<typeof setTimeout>
    const away = () => {
      if (document.visibilityState === 'visible') useAgentPlace.setState({ walk: -(120 + Math.random() * 320) }) // tokens-ok: how far it walks, px
      t = setTimeout(back, WALK_MS)
    }
    const back = () => {
      useAgentPlace.setState({ walk: 0 })
      t = setTimeout(away, STILL_MS * (1 + Math.random()))
    }
    t = setTimeout(away, STILL_MS)
    return () => {
      clearTimeout(t)
      useAgentPlace.setState({ walk: 0 })
    }
  }, [idle])
}

const keepHome = (home: Point) => {
  keepLocal(KEY.agentHome, home.x || home.y ? `${Math.round(home.x)},${Math.round(home.y)}` : null)
  useAgentPlace.setState({ home })
}
function homeAt(x: number, y: number): Point {
  const gap = tokenPx('--space-3')
  const size = tokenPx('--orb')
  const room = roomNow(gap)
  const to = { x: Math.min(0, x - (room.r - size)), y: Math.min(0, y - (room.b - size)) }
  return Math.hypot(to.x, to.y) < CORNER ? { x: 0, y: 0 } : to
}

// The orb picked up: over a card (or the cards picked together) it would be asked about them, anywhere else it stays
// there. A press that doesn't move is the press.
export function pickUpOrb(e: ReactPointerEvent<HTMLElement>) {
  if (e.button !== 0 || isPhone() || useAgent.getState().mode === 'full') return
  const [x0, y0] = [e.clientX, e.clientY]
  let on = false
  let cards: { id: string; b: Box }[] = []
  let many: { ids: string[]; b: Box } | null = null
  const under = (x: number, y: number): string[] => {
    const hit = (b: Box) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h
    if (many && hit(many.b)) return many.ids
    // The smallest: a package's frame holds its cards.
    const one = cards.filter((c) => hit(c.b)).sort((a, b) => a.b.w * a.b.h - b.b.w * b.b.h)[0]
    return one ? [one.id] : []
  }
  pressDrag(
    (ev) => {
      if (!on && Math.hypot(ev.clientX - x0, ev.clientY - y0) < DRAG_PX) return
      if (!on) {
        on = true
        const ids = new Set([...document.querySelectorAll('[data-app] [data-target^="card:"]')].map((c) => c.getAttribute('data-target')!.slice(5)))
        cards = [...ids].flatMap((id) => {
          const b = cardBox(id)
          return b ? [{ id, b }] : []
        })
        const picked = selectedIds().filter((id) => ids.has(id))
        const round = picked.length > 1 ? roundBoxes(picked.map(cardBox).filter((b) => !!b)) : null
        many = round && { ids: picked, b: round }
      }
      const over = under(ev.clientX, ev.clientY)
      useAgentPlace.setState({ held: { x: ev.clientX, y: ev.clientY }, over: over.join() === place().over.join() ? place().over : over })
    },
    (ev) => {
      if (!on) return
      swallowClick()
      const { over } = place()
      useAgentPlace.setState({ held: null, over: [], walk: 0 })
      if (ev.type === 'pointercancel') return
      if (over.length) return agentActions.askAbout(over)
      const size = tokenPx('--orb')
      keepHome(homeAt(ev.clientX - size / 2, ev.clientY - size / 2))
      if (useAgent.getState().by) agentActions.standBy(null)
    },
  )
}

// The panel moved by its head: the pair goes where it is put, off what it stood by.
export function dragPanel(e: ReactPointerEvent<HTMLElement>, orb: HTMLElement | null) {
  if (e.button !== 0 || isPhone() || !orb || (e.target as Element).closest('button, a, input, textarea, [role=combobox]')) return
  e.preventDefault()
  const [x0, y0] = [e.clientX, e.clientY]
  const r = orb.getBoundingClientRect()
  let on = false
  pressDrag((ev) => {
    if (!on && Math.hypot(ev.clientX - x0, ev.clientY - y0) < DRAG_PX) return
    if (!on && useAgent.getState().by) agentActions.standBy(null)
    on = true
    keepHome(homeAt(r.left + ev.clientX - x0, r.top + ev.clientY - y0))
  })
}
