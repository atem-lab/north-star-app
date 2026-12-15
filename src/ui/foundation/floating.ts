// The one place what floats is placed (D-093; D-482's step 4: every menu, a Select's list, a tip): fixed to the viewport
// in a portal, so a scrolling panel or table can't clip it and a docked column can't cover it. From an anchor (below it
// unless it only fits above, `above` the other way round, `right` beside it, `end` lined up with its right edge) or at a
// point (a right-click: there, moved left or up to stay inside its space). Below the anchor unless it only fits above; kept inside its side panel, else the app's box (clear of the assistant's
// window, D-081). Inside a modal <dialog> it goes in the dialog (the top layer would hide it otherwise), measured from the
// dialog's padding box, since a filtered dialog is the containing block for fixed children.
import { tokenPx } from '../../styles/cssToken'
import { sheetEdges } from './sheet'
import { useLayoutEffect, useState, type RefObject } from 'react'

export type Floating = {
  host: HTMLElement
  style: { left: number; top: number | 'auto'; bottom: number | 'auto'; width?: number; minWidth?: number }
}

// How it hangs from its anchor, or the point it opens at and the space it stays in.
export type Place = { side?: 'below' | 'above' | 'right'; end?: boolean; point?: readonly [number, number]; within?: RefObject<HTMLElement | null> }

function floatFrom(
  anchor: HTMLElement,
  { height, width, minWidth = tokenPx('--size-xs') }: { height: number; width?: number; minWidth?: number },
  { side = 'below', end }: Place = {},
): Floating {
  const dialog = anchor.closest('dialog')
  const r = anchor.getBoundingClientRect()
  const box = dialog?.getBoundingClientRect()
  const origin = box && dialog ? { left: box.left + dialog.clientLeft, top: box.top + dialog.clientTop } : { left: 0, top: 0 }
  const viewHeight = dialog?.clientHeight ?? window.innerHeight
  // On the main screen: up to where a docked column starts.
  const right = anchor.closest('[data-app]')
    ? window.innerWidth - sheetEdges().x1
    : ((anchor.closest('[data-side-panel]') ?? dialog)?.getBoundingClientRect().right ?? window.innerWidth)
  const w = width ?? Math.max(r.width, minWidth)
  const edge = tokenPx('--space-2')
  const gap = tokenPx('--space-1')
  const size = width === undefined ? { minWidth: w } : { width: w }
  const host = dialog ?? document.body
  // Beside it, its top level with the anchor's, kept inside the window's height.
  if (side === 'right') {
    const top = Math.max(edge, Math.min(r.top, viewHeight - height - edge))
    return { host, style: { left: r.right + edge - origin.left, top: top - origin.top, bottom: 'auto', ...size } }
  }
  const from = end ? r.right - w : r.left
  const left = Math.max(edge, Math.min(from, right - w - tokenPx('--line-w'))) - origin.left
  const below = window.innerHeight - r.bottom
  const fitsBelow = below >= height + edge
  const fitsAbove = r.top >= height + edge
  const up = side === 'above' ? fitsAbove || r.top > below : !fitsBelow && r.top > below
  return {
    host,
    style: up ? { left, top: 'auto', bottom: viewHeight - (r.top - origin.top) + gap, ...size } : { left, top: r.bottom - origin.top + gap, bottom: 'auto', ...size },
  }
}

// At a point (client px), moved left or up so it stays inside its space (`within`, else the window), a small margin
// kept from every edge; on the canvas inside what's seen of it between the docked columns (D-435).
function floatAt(point: readonly [number, number], { height, width }: { height: number; width: number }, within?: HTMLElement | null): Floating {
  const m = tokenPx('--space-2')
  const b = within?.getBoundingClientRect() ?? { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight }
  const onCanvas = !!within?.closest('[data-canvas]')
  const x0 = Math.max(0, b.left, onCanvas ? sheetEdges().x0 : 0)
  const x1 = Math.min(window.innerWidth, b.right, onCanvas ? window.innerWidth - sheetEdges().x1 : window.innerWidth)
  const y0 = Math.max(0, b.top)
  const y1 = Math.min(window.innerHeight, b.bottom)
  return {
    host: document.body,
    style: { left: Math.max(x0 + m, Math.min(point[0], x1 - width - m)), top: Math.max(y0 + m, Math.min(point[1], y1 - height - m)), bottom: 'auto' },
  }
}

// Something floating at an anchor while `on` (D-403: a popover and a tip each measured and placed themselves, and only
// the popover followed a scroll): first drawn unseen (`null`), measured by its own height, then placed; it follows its
// anchor when the page or a panel scrolls or the window resizes. `fit`: the width floatFrom keeps it within.
// `place`: how it hangs from the anchor, or the point it opens at (then `anchor` may hold nothing).
export function useFloating(anchor: RefObject<HTMLElement | null>, box: RefObject<HTMLElement | null>, on: boolean, fit: { width?: number; minWidth?: number } = {}, place: Place = {}): Floating | null {
  const [at, setAt] = useState<Floating | null>(null)
  const { width, minWidth } = fit
  const { side, end, point, within } = place
  const px = point?.[0]
  const py = point?.[1]
  useLayoutEffect(() => {
    if (!on) return setAt(null)
    const place = () => {
      const height = box.current?.offsetHeight ?? 0
      if (px !== undefined && py !== undefined) return setAt(floatAt([px, py], { height, width: box.current?.offsetWidth ?? 0 }, within?.current))
      if (!anchor.current) return
      setAt(floatFrom(anchor.current, { height, width, minWidth }, { side, end }))
    }
    place()
    // Not a scroll inside the floating thing itself.
    const onMove = (e: Event) => !(e.target instanceof Node && box.current?.contains(e.target)) && place()
    window.addEventListener('scroll', onMove, true)
    window.addEventListener('resize', onMove)
    // Its own size changes as it builds or as typing narrows it: placed again.
    const ro = new ResizeObserver(() => place())
    if (box.current) ro.observe(box.current)
    return () => {
      ro.disconnect()
      window.removeEventListener('scroll', onMove, true)
      window.removeEventListener('resize', onMove)
    }
  }, [anchor, box, on, width, minWidth, side, end, px, py, within])
  return at
}
