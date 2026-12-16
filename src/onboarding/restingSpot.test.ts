import { describe, expect, it } from 'vitest'
import { restingSpot } from './restingSpot'

const area = { left: 0, top: 50, right: 1000, bottom: 800 }
const chip = { w: 300, h: 80 }

describe('restingSpot', () => {
  it('goes above when there is room', () => {
    expect(restingSpot({ left: 100, top: 400, right: 300, bottom: 500 }, [150, 450], chip, area, 8)).toEqual({ x: 100, y: 312 })
  })
  it('goes below a thing near the top', () => {
    expect(restingSpot({ left: 100, top: 60, right: 300, bottom: 160 }, [150, 100], chip, area, 8)).toEqual({ x: 100, y: 168 })
  })
  it('goes beside a thing as tall as the screen', () => {
    expect(restingSpot({ left: 100, top: 50, right: 400, bottom: 800 }, [150, 400], chip, area, 8)).toEqual({ x: 408, y: 50 })
  })
  it('stays inside a thing that fills the screen, beside the pointer and clear of it', () => {
    expect(restingSpot({ left: 0, top: 50, right: 1000, bottom: 800 }, [800, 700], chip, area, 8)).toEqual({ x: 492, y: 612 })
  })
})
