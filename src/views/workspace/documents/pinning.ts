// Putting a pin (D-521, docs/specs/media.md §8e): which picture waits for its spot, and what a press or a moment starts.
// Apart from what draws pins (Pins.tsx, a part), so the canvas's tools and its right-click can ask without fetching it.
import { create } from 'zustand'
import { CANVAS } from '../../../data/labels'
import type { ThreadPin } from '../../../data/model'
import { share, shownIn } from '../../../model/pins'
import { startComment } from '../threads/threadView'
import { useSound } from './playing'

// The document whose picture waits for a press on the spot.
export const usePinning = create<{ doc: string | null }>(() => ({ doc: null }))
export const startPinning = (doc: string) => usePinning.setState({ doc })
export const stopPinning = () => usePinning.setState({ doc: null })

// A pin begun: its conversation opens in Talk, nothing written until its first message is sent.
export function pinAt(doc: string, pin: ThreadPin) {
  stopPinning()
  startComment({ on: 'media', targetId: doc, planeId: CANVAS, at: [0, 0], pin })
}

// Where a recording is now in this tab, playing or left.
export function momentOf(doc: string) {
  const s = useSound.getState()
  return Math.round((s.d?.id === doc ? s.at : (s.left[doc] ?? 0)) * 10) / 10
}

// What's under a point of the screen inside `root`: the document there and the spot or the moment, read off its layer
// (PinLayer.tsx) as it stands on the screen, at whatever zoom.
export function pinUnder(root: Element | null | undefined, x: number, y: number): { doc: string; pin: ThreadPin } | null {
  for (const el of root?.querySelectorAll<HTMLElement>('[data-pins]') ?? []) {
    const r = el.getBoundingClientRect()
    const [w, h] = [Number(el.dataset.w), Number(el.dataset.h)]
    const at = el.dataset.on === 'wave' ? { x: 0, y: 0, w: r.width, h: r.height } : shownIn(r.width, r.height, w, h)
    const [fx, fy] = [(x - r.x - at.x) / at.w, (y - r.y - at.y) / at.h]
    if (!(fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1)) continue
    const doc = el.dataset.pins!
    const from = el.dataset.from?.split(',').map(Number)
    if (el.dataset.on !== 'wave') {
      const [x0, y0, kw, kh] = from ?? [0, 0, 1, 1]
      return { doc, pin: { x: share(x0 + fx * kw), y: share(y0 + fy * kh), ...(el.dataset.shot && { shot: el.dataset.shot }) } }
    }
    // A recording whose length isn't known has no moments to point at.
    if (w > 0) return { doc, pin: { t: Math.round(((from?.[0] ?? 0) + fx * w) * 10) / 10 } }
  }
  return null
}
