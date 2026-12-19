import { describe, expect, it } from 'vitest'
import { clipKept, clipTo, cropBy, cropKept, keepShape, partIn, peaksIn, inClip } from '../../src/model/parts'

const WHOLE = { x: 0, y: 0, w: 1, h: 1 }
describe('a picture’s part', () => {
  it('is dragged by a side, never out of the picture nor under its least', () => {
    expect(cropBy(WHOLE, 'w', 0.25, 0)).toEqual({ x: 0.25, y: 0, w: 0.75, h: 1 })
    expect(cropBy(WHOLE, 'se', 0.5, -0.4)).toEqual({ x: 0, y: 0, w: 1, h: 0.6 })
    expect(cropBy({ x: 0.5, y: 0.5, w: 0.5, h: 0.5 }, 'nw', 0.9, 0.9)).toEqual({ x: 0.95, y: 0.95, w: 0.05, h: 0.05 })
  })
  it('moves whole and stops at the edges', () => {
    expect(cropBy({ x: 0.2, y: 0.2, w: 0.5, h: 0.5 }, 'move', 0.9, -0.9)).toEqual({ x: 0.5, y: 0, w: 0.5, h: 0.5 })
  })
  it('that is all of it is none', () => {
    expect(cropKept(WHOLE)).toBeNull()
    expect(cropKept({ ...WHOLE, w: 0.5 })).toEqual({ ...WHOLE, w: 0.5 })
  })
  it('stands whole in its box, the picture round it', () => {
    // The right half of a 200 × 100 picture is 100 × 100: in 300 × 100 it stands in the middle.
    expect(partIn(300, 100, { width: 200, height: 100 }, { x: 0.5, y: 0, w: 0.5, h: 1 })).toEqual({ part: { x: 100, y: 0, w: 100, h: 100 }, whole: { x: 0, y: 0, w: 200, h: 100 } })
  })
})
describe('a recording’s part', () => {
  it('has ends that never cross nor leave it', () => {
    expect(clipTo({ start: 0, end: 60 }, 'start', 70, 60)).toEqual({ start: 59, end: 60 })
    expect(clipTo({ start: 10, end: 60 }, 'end', 99, 60)).toEqual({ start: 10, end: 60 })
    expect(clipTo({ start: 10, end: 60 }, 'end', 3, 60)).toEqual({ start: 10, end: 11 })
  })
  it('that is all of it is none', () => {
    expect(clipKept({ start: 0, end: 60 }, 60)).toBeNull()
    expect(clipKept({ start: 0, end: 30 }, 60)).toEqual({ start: 0, end: 30 })
  })
  it('holds its first moment, not its last; its bars are its own', () => {
    expect([inClip(10, { start: 10, end: 20 }), inClip(20, { start: 10, end: 20 }), inClip(5)]).toEqual([true, false, true])
    expect(peaksIn([1, 2, 3, 4], 40, { start: 10, end: 30 })).toEqual([2, 3])
    expect(peaksIn([1, 2], 0, { start: 10, end: 30 })).toEqual([1, 2])
  })
})
describe('a picture’s piece resized', () => {
  const min = { w: 325, h: 200 }
  const from = { x: 0, y: 0, w: 640, h: 300 }
  it('keeps its shape by the side held', () => {
    expect(keepShape(from, { ...from, w: 840 }, 'e', 0.5, 40, min)).toEqual({ x: 0, y: 0, w: 840, h: 400 })
    expect(keepShape(from, { ...from, y: -100, h: 400 }, 'n', 0.5, 40, min)).toEqual({ x: 0, y: -100, w: 840, h: 400 })
    expect(keepShape(from, { x: -200, y: 0, w: 840, h: 300 }, 'sw', 0.5, 40, min)).toEqual({ x: -200, y: 0, w: 840, h: 400 })
  })
  it('never under the least a piece may be', () => {
    expect(keepShape(from, { ...from, w: 325 }, 'e', 0.5, 40, min)).toEqual({ x: 0, y: 0, w: 440, h: 200 })
  })
})
