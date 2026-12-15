// @vitest-environment happy-dom
// The workspaces page's greeting (D-484): by the clock, every third opening in this browser a line from LINES, never
// the same twice in a row, counted only in this browser.
import { afterEach, describe, expect, it } from 'vitest'
import { EVERY, LINES, byClock, nextGreeting, withName } from '../../src/views/workspaces/greetings'
import { KEY } from '../../src/state/local'

afterEach(() => localStorage.clear())
const MIN = 60_000

describe('the greeting', () => {
  it('is by the clock, and every third opening a line', () => {
    const got = [1, 2, 3, 4, 5, 6].map((i) => nextGreeting('Ada', i * MIN, 9, () => 0.5))
    expect(got[0]).toBe('Good morning, Ada')
    expect(got[1]).toBe('Good morning, Ada')
    expect(LINES.map((l) => withName(l, 'Ada'))).toContain(got[EVERY - 1])
    expect(got[3]).toBe('Good morning, Ada')
  })

  it('never shows the same line twice in a row', () => {
    const lines = [1, 2, 3, 4, 5, 6].map((i) => nextGreeting(undefined, i * MIN, 9, () => 0.5)).filter((_, i) => (i + 1) % EVERY === 0)
    expect(lines[0]).not.toBe(lines[1])
  })

  it('opened again at once says the same', () => {
    for (const i of [1, 2]) nextGreeting('Ada', i * MIN, 15)
    const third = nextGreeting('Ada', 3 * MIN, 15, () => 0)
    expect(nextGreeting('Ada', 3 * MIN + 500, 15)).toBe(third)
  })

  it('reads with and without a name, and is kept in this browser', () => {
    expect(byClock(20)).toBe('Good evening')
    expect(byClock(13, 'Ada')).toBe('Good afternoon, Ada')
    for (const l of LINES) expect(withName(l)).not.toMatch(/[{}]|^,|\s,/)
    nextGreeting('Ada', MIN, 9)
    expect(localStorage.getItem(KEY.greeting)).toContain('"n":1')
  })
})
