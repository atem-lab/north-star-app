// Pins (D-521, docs/specs/media.md §8e): conversations on one spot of a picture or one moment of a recording. Which ones
// an item has, how each is called, and where a spot falls on the screen. Pure: no Firebase, no page.
import type { Thread, ThreadPin } from '../data/model'
import { clock } from './words'

type Pinned = Pick<Thread, 'on' | 'targetId' | 'pin' | 'createdAt' | 'resolved'> & { id: string }

const byItem = new WeakMap<readonly Pinned[], Map<string, { t: Pinned; n: number }[]>>()
const NONE: never[] = []

// An item's pins in the order they were put, each with its number; resolved ones keep theirs, so a number said in a
// message stays right. Worked out once per list of threads.
export function pinsOn<T extends Pinned>(threads: readonly T[], docId: string): { t: T; n: number }[] {
  let m = byItem.get(threads)
  if (!m) {
    m = new Map()
    for (const t of threads) {
      if (t.on !== 'media' || !t.pin) continue
      const had = m.get(t.targetId)
      if (had) had.push({ t, n: 0 })
      else m.set(t.targetId, [{ t, n: 0 }])
    }
    for (const list of m.values()) list.sort((a, b) => a.t.createdAt - b.t.createdAt || (a.t.id < b.t.id ? -1 : 1)).forEach((x, i) => (x.n = i + 1))
    byItem.set(threads, m)
  }
  return (m.get(docId) as { t: T; n: number }[] | undefined) ?? NONE
}

// What can be pinned: a picture or a recording everyone sees, or a link with a picture of its site (firestore.rules says
// the same).
export const canPin = (d: { kind: string; shared: boolean; path?: string; shot?: unknown }) => d.shared && (d.kind === 'link' ? !!d.shot : !!d.path && (d.kind === 'image' || d.kind === 'audio'))
// The pins on what's shown: a link's are on one of its pictures each, and stay with it.
export const pinsShown = <T extends Pinned>(pins: { t: T; n: number }[], shot?: { id: string }) => (shot ? pins.filter(({ t }) => t.pin && 'x' in t.pin && t.pin.shot === shot.id) : pins)

// How a pin is called, before its item's name: its moment, or its number on the picture.
export const pinName = (pin: ThreadPin, n: number) => ('t' in pin ? clock(pin.t) : `pin ${n}`)

export type Box = { x: number; y: number; w: number; h: number }
// Where a picture of `iw` × `ih` stands whole in a box, as `object-fit: contain` puts it; its shape not known, the box.
export function shownIn(w: number, h: number, iw = 0, ih = 0): Box {
  if (!(w > 0 && h > 0 && iw > 0 && ih > 0)) return { x: 0, y: 0, w, h }
  const k = Math.min(w / iw, h / ih)
  return { x: (w - iw * k) / 2, y: (h - ih * k) / 2, w: iw * k, h: ih * k }
}

// A share kept inside the thing and short enough to write.
export const share = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 10000) / 10000
// How far an arrow key moves a spot or a part, a share of the picture.
export const SPOT_STEP = 0.02
