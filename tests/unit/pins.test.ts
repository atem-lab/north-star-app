import { describe, expect, it } from 'vitest'
import { canPin, pinName, pinsOn, share, shownIn } from '../../src/model/pins'

const t = (id: string, targetId: string, createdAt: number, more = {}) => ({ id, on: 'media' as const, targetId, createdAt, pin: { x: 0.5, y: 0.5 }, ...more })

describe('pins', () => {
  it('numbers an item’s pins as they were put, a resolved one keeping its number', () => {
    const list = [t('c', 'd1', 3), t('a', 'd1', 1, { resolved: true }), t('b', 'd2', 2), { ...t('x', 'd1', 0), on: 'card' as const }]
    expect(pinsOn(list, 'd1').map((p) => [p.t.id, p.n])).toEqual([['a', 1], ['c', 2]])
    expect(pinsOn(list, 'd2').map((p) => p.n)).toEqual([1])
    expect(pinsOn(list, 'gone')).toEqual([])
  })
  it('only a shared picture or recording with its file', () => {
    const d = { kind: 'image', shared: true, path: 'a' }
    expect(canPin(d)).toBe(true)
    expect(canPin({ ...d, kind: 'audio' })).toBe(true)
    expect(canPin({ ...d, shared: false })).toBe(false)
    expect(canPin({ ...d, kind: 'pdf' })).toBe(false)
    expect(canPin({ ...d, path: undefined })).toBe(false)
  })
  it('is called by its moment or its number', () => {
    expect(pinName({ t: 84 }, 3)).toBe('1:24')
    expect(pinName({ x: 0, y: 0 }, 3)).toBe('pin 3')
  })
  it('stands where the whole picture does', () => {
    expect(shownIn(400, 200, 100, 100)).toEqual({ x: 100, y: 0, w: 200, h: 200 })
    expect(shownIn(200, 400, 100, 100)).toEqual({ x: 0, y: 100, w: 200, h: 200 })
    expect(shownIn(200, 100)).toEqual({ x: 0, y: 0, w: 200, h: 100 })
    expect(share(1.2)).toBe(1)
    expect(share(-1)).toBe(0)
  })
})
