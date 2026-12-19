// A part of a picture or a recording shown on one piece (D-521, docs/specs/media.md §8e): `crop` as shares of the whole
// picture, `clip` in seconds of the whole recording. The item is kept once and whole; each piece says what it shows of
// it. Pure: no Firebase, no page.
import { resizedBox, type Box } from './resizeBox'
import { share, shownIn } from './pins'

export type Crop = Box
export type Clip = { start: number; end: number }
export type Part = { crop?: Crop; clip?: Clip }

// The least that can be kept: a twentieth of the picture a side, one second (firestore.rules says the same).
export const CROP_LEAST = 0.05
export const CLIP_LEAST = 1
const WHOLE: Crop = { x: 0, y: 0, w: 1, h: 1 }

const tenth = (s: number) => Math.round(s * 10) / 10
const between = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

// What is kept after a side, a corner or the whole of it (`move`) went by a share of the picture; never out of it.
export function cropBy(from: Crop, handle: string, dx: number, dy: number): Crop {
  if (handle === 'move') return { ...from, x: share(between(from.x + dx, 0, 1 - from.w)), y: share(between(from.y + dy, 0, 1 - from.h)) }
  const b = resizedBox(from, handle, dx, dy, (v) => between(v, 0, 1), { w: CROP_LEAST, h: CROP_LEAST })
  return { x: share(b.x), y: share(b.y), w: share(b.w), h: share(b.h) }
}
// The whole picture is no part of it: nothing is kept then.
export const cropKept = (c: Crop): Crop | null => (c.w > 0.995 && c.h > 0.995 ? null : c)

// One end of a clip put at a moment of a recording `length` long.
export function clipTo(from: Clip, end: 'start' | 'end', at: number, length: number): Clip {
  return end === 'start' ? { ...from, start: tenth(between(at, 0, from.end - CLIP_LEAST)) } : { ...from, end: tenth(between(at, from.start + CLIP_LEAST, length)) }
}
export const clipKept = (c: Clip, length: number): Clip | null => (c.start < 0.05 && c.end > length - 0.1 ? null : c)
// Whether a moment is in what's shown; with no clip, every one is.
export const inClip = (at: number, clip?: Clip) => !clip || (at >= clip.start && at < clip.end)

// The part's shape, in the picture's px.
export const partSize = (d: { width?: number; height?: number }, crop: Crop = WHOLE) => ({ w: (d.width ?? 0) * crop.w, h: (d.height ?? 0) * crop.h })
// Where the part stands in a box `w` × `h`, and where the whole picture would be round it.
export function partIn(w: number, h: number, d: { width?: number; height?: number }, crop: Crop = WHOLE): { part: Box; whole: Box } {
  const size = partSize(d, crop)
  const part = shownIn(w, h, size.w, size.h)
  return { part, whole: { x: part.x - (crop.x / crop.w) * part.w, y: part.y - (crop.y / crop.h) * part.h, w: part.w / crop.w, h: part.h / crop.h } }
}

// A picture's piece resized keeps its shape: `to` is the box the handle asked for, `shape` the picture's height by its
// width, `inset` what its spine takes of the width. The sides that weren't held stay where they are.
export function keepShape(from: Box, to: Box, handle: string, shape: number, inset: number, min: { w: number; h: number }): Box {
  let w = handle === 'n' || handle === 's' ? to.h / shape + inset : to.w
  w = Math.max(w, min.w, min.h / shape + inset)
  const h = Math.round((w - inset) * shape)
  w = Math.round(w)
  return { x: handle.includes('w') ? from.x + from.w - w : from.x, y: handle.includes('n') ? from.y + from.h - h : from.y, w, h }
}

// A wave's bars between two moments.
export function peaksIn(peaks: readonly number[] | undefined, length: number, clip?: Clip): readonly number[] | undefined {
  if (!peaks?.length || !clip || !(length > 0)) return peaks
  return peaks.slice(Math.floor((clip.start / length) * peaks.length), Math.max(1, Math.ceil((clip.end / length) * peaks.length)))
}
