// A source (data/live.ts, D-458): whoever reads the same key shares one listener and one answer.
import { describe, expect, it } from 'vitest'
import { sourceListen, sourceNow, sourcesNow, type Start } from '../../src/data/live'

const tick = () => new Promise((r) => setTimeout(r, 5))

// A made-up server: counts the listeners started and stopped, and answers when told to.
function server<T>() {
  let set: ((data: T) => void) | null = null
  let fail: ((e: Error) => void) | null = null
  const s = { started: 0, stopped: 0, answer: (d: T) => set?.(d), refuse: (e: Error) => fail?.(e) }
  const start: Start<T> = (a, b) => {
    s.started++
    set = a
    fail = b
    return () => void s.stopped++
  }
  return { s, start }
}

describe('a source', () => {
  it('waits with what it starts with, then has the answer', () => {
    const { s, start } = server<number[]>()
    const none: number[] = []
    const off = sourceListen('t:waits', none, start, () => {})
    expect(sourceNow('t:waits', none)).toEqual({ data: [], isLoading: true, error: null })
    s.answer([1, 2])
    expect(sourceNow('t:waits', none)).toEqual({ data: [1, 2], isLoading: false, error: null })
    off()
  })

  it('is one listener for everyone who reads the same key, and tells each of a change', () => {
    const { s, start } = server<string>()
    let a = 0
    let b = 0
    const offA = sourceListen('t:shared', '', start, () => a++)
    const offB = sourceListen('t:shared', '', start, () => b++)
    expect(s.started).toBe(1)
    s.answer('here')
    expect([a, b]).toEqual([1, 1])
    offA()
    offB()
  })

  it('gives one who comes later the answer at once', () => {
    const { s, start } = server<string>()
    const off = sourceListen('t:later', '', start, () => {})
    s.answer('here')
    // Before listening, as a component reads it while it draws.
    expect(sourceNow('t:later', '')).toEqual({ data: 'here', isLoading: false, error: null })
    off()
  })

  it('stops when the last one leaves, and starts anew for the next', async () => {
    const { s, start } = server<string>()
    const off1 = sourceListen('t:stops', '', start, () => {})
    const off2 = sourceListen('t:stops', '', start, () => {})
    off1()
    await tick()
    expect(s.stopped).toBe(0)
    off2()
    await tick()
    expect(s.stopped).toBe(1)
    expect(sourcesNow()).not.toContain('t:stops')
    const off3 = sourceListen('t:stops', '', start, () => {})
    expect(s.started).toBe(2)
    expect(sourceNow('t:stops', '').isLoading).toBe(true)
    off3()
  })

  it('keeps its listener when one leaves and comes back in the same breath', async () => {
    const { s, start } = server<string>()
    sourceListen('t:back', '', start, () => {})()
    const off = sourceListen('t:back', '', start, () => {})
    await tick()
    expect([s.started, s.stopped]).toEqual([1, 0])
    off()
  })

  it('says a failure, with what it started with as its data', () => {
    const { s, start } = server<number[]>()
    const none: number[] = []
    const off = sourceListen('t:fails', none, start, () => {})
    s.answer([1])
    s.refuse(new Error('no permission'))
    const now = sourceNow('t:fails', none)
    expect(now.data).toBe(none)
    expect(now.isLoading).toBe(false)
    expect(now.error?.message).toBe('no permission')
    off()
  })
})
