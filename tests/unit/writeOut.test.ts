import { describe, expect, it } from 'vitest'
import { cutsAt, firstSaid, isWorking, silentIn, STRETCH, WRITE_OUT_STALE_MS, wordsIn, writeOutMicro } from '../../src/model/writeOut'
import { readPauses } from '../../functions/src/writeOut'

describe('where a recording is cut', () => {
  it('a short one isn’t', () => expect(cutsAt([{ start: 12, end: 13 }], 30)).toEqual([]))
  it('in the middle of the longest pause it can reach', () => {
    expect(cutsAt([{ start: 4, end: 9 }, { start: 14, end: 14.6 }, { start: 22, end: 24 }], 40)).toEqual([23])
  })
  it('at thirty seconds when nobody pauses, every stretch within its bounds', () => {
    const cuts = cutsAt([], 95)
    expect(cuts).toEqual([30, 60, 90])
    const long = cutsAt(Array.from({ length: 300 }, (_, i) => ({ start: i * 7.3, end: i * 7.3 + 0.5 })), 2000)
    const all = [0, ...long]
    for (let i = 1; i < all.length; i++) {
      expect(all[i] - all[i - 1]).toBeGreaterThanOrEqual(STRETCH.least)
      expect(all[i] - all[i - 1]).toBeLessThanOrEqual(STRETCH.most)
    }
  })
  it('a pause longer than a stretch doesn’t hold it up', () => expect(cutsAt([{ start: 5, end: 200 }], 210).every((c, i, a) => c > (a[i - 1] ?? 0))).toBe(true))
  it('a line starts where someone speaks', () => {
    expect(firstSaid([{ start: 20, end: 60.5 }], 57.9, 77)).toBe(60.3)
    expect(firstSaid([{ start: 5, end: 6 }], 0, 20)).toBe(0)
  })
  it('silence is told apart from speech', () => {
    expect(silentIn([{ start: 0, end: 31 }], 5, 30)).toBe(true)
    expect(silentIn([{ start: 0, end: 20 }], 5, 30)).toBe(false)
  })
})
it('ffmpeg’s words are read: pauses, one still open at the end, the last length said', () => {
  const said = 'size=N/A time=00:00:10.00 bitrate\n[silencedetect @ 0x1] silence_start: -0.01\n[silencedetect @ 0x1] silence_end: 1.5 | silence_duration: 1.5\n[silencedetect @ 0x1] silence_start: 61.25\nsize=N/A time=00:01:02.50 bitrate=N/A'
  expect(readPauses(said)).toEqual({ pauses: [{ start: 0, end: 1.5 }, { start: 61.25, end: 62.5 }], length: 62.5 })
})
it('costs by the minute, counts words, and a dead one may be asked for again', () => {
  expect(writeOutMicro(3600)).toBe(270_000)
  expect(wordsIn([{ t: 0, text: 'ten  loaves a day' }, { t: 9, text: '', failed: true }])).toBe(4)
  const w = { state: 'working' as const, run: 'r', by: 'u', at: 0, updatedAt: 1000, done: 0, total: 1 }
  expect([isWorking(w, 2000), isWorking(w, 1000 + WRITE_OUT_STALE_MS), isWorking({ ...w, state: 'done' }, 2000)]).toEqual([true, false, false])
})
