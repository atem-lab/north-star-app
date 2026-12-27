// What you open comes to the middle of what's seen of its plane (D-516): the card picked, once the press lets go (a drag
// that starts on it isn't taken from under the hand), with what stands where a column docks or leaves meanwhile. As its
// panel closes the view goes back where it was, unless you moved it since; moved while it's open, it's left alone.
// While you follow someone their view leads (D-193).
import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { type Card } from '../../../data/cards'
import { planeOf } from '../../../data/places'
import { usePresence } from '../../../data/presence'
import { DUR, easeInOut } from '../../../ui/foundation/motion'
import { onSheetEdges, takeTheRide } from '../../../ui/foundation/sheet'
import { onPlane } from './selection'
import { glide, headedTo, planeArea, useCanvasView, type PlaneCam } from './viewStore'
import { cardBoxOf } from '../../../model/cards'

const near = (a: PlaneCam, b: PlaneCam) => Math.abs(a.ox - b.ox) < 1 && Math.abs(a.oy - b.oy) < 1 && a.zoom === b.zoom

// The card whose panel stands open on the plane in focus, as the plane draws it: what it's tied to stays lit, the rest
// dims. Not while it's pressed, a link is drawn or cards are picked: then everything is there to be seen.
type View = ReturnType<typeof useCanvasView.getState>
export const openedCard = (s: View) => (s.cardMulti.length || s.cardHeld || s.linking || s.dragShift || s.packing || s.panelShut === s.cardSelected ? null : s.cardSelected)

export function useOpenedInMiddle(card: Card | undefined) {
  const plane = useSearchParams()[0].get('focus')
  // What's seen of the canvas: a column docking or leaving, something opened beside the plane.
  const pad = useCanvasView((s) => s.pad)
  const held = useCanvasView((s) => s.cardHeld)
  const was = useRef<{ id: string; home: PlaneCam | null; at: PlaneCam } | null>(null)
  const place = useRef(() => {})
  // The sheet starting to move is heard at once (after the canvas has its new `pad`), not a frame or two later when
  // React gets to the effect: else the canvas draws back before the view moves and the card steps the wrong way first.
  useEffect(() => onSheetEdges(() => queueMicrotask(() => place.current())), [])
  // Kept current each draw, so the sheet's call reads this card.
  useEffect(() => {
    place.current = () => {
      const s = useCanvasView.getState()
      const { cam: go, way } = headedTo()
      if (!go || s.focusLeaving) return void (was.current = null)
      const last = was.current
      // The view is where this left it (or on its way there).
      const ours = !!last && near(go, last.at)
      // While the canvas draws back for a column docking or leaving, the view takes its ride: the two move in the same
      // frames on one curve, so they add up to one way even on a busy page (where the canvas's CSS transition would run
      // on while the view's glide waits, and the card step back and forth).
      const to = (cam: PlaneCam) => {
        if (!s.planeCam) return
        const hold = takeTheRide(DUR.glide)
        const ease = hold ? (p: number) => (hold(easeInOut(p)), easeInOut(p)) : undefined
        glide(s.planeCam, cam, DUR.glide, (v) => useCanvasView.setState({ planeCam: v }), ease)
      }
      if (!card) {
        was.current = null
        if (ours && last.home) to(last.home)
        return
      }
      if (held || planeOf(card) !== plane || usePresence.getState().following) return
      if (last?.id === card.id && !ours) return
      // Gone to by something else (the finder, a place): that's where the view is now, nothing to go back to.
      const home = ours ? last.home : way ? null : go
      const b = onPlane.boxes().find((x) => x.id === card.id)?.box ?? cardBoxOf(card)
      const a = planeArea()
      const at = { zoom: go.zoom, ox: Math.round(a.x + a.w / 2 - (b.x + b.w / 2) * go.zoom), oy: Math.round(a.h / 2 - (b.y + b.h / 2) * go.zoom) }
      // Put down by a drag: it stays where it was put, only clear of what docked over it.
      if (s.cardCarried === card.id) {
        const [x0, x1] = [go.ox + b.x * go.zoom, go.ox + (b.x + b.w) * go.zoom]
        const edge = 48
        const by = x1 > a.x + a.w - edge ? a.x + a.w - edge - x1 : x0 < a.x + edge ? a.x + edge - x0 : 0
        Object.assign(at, { ox: go.ox + by, oy: go.oy })
      }
      was.current = { id: card.id, home, at }
      if (!near(go, at)) to(at)
    }
  })
  // When a card is picked or let go, or what's seen of the canvas changes.
  useEffect(() => place.current(), [card?.id, pad, held])
}
