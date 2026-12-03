// Reading may be partial, writing never is (state/whole.ts, D-458).
import { describe, expect, it } from 'vitest'
import { isWhole, setWhole, whenWhole } from '../../src/state/whole'

describe('the whole workspace', () => {
  it('is here when no workspace is open', () => {
    expect(isWhole()).toBe(true)
  })

  it('whenWhole settles at once when it is here', async () => {
    let done = false
    void whenWhole().then(() => (done = true))
    await Promise.resolve()
    expect(done).toBe(true)
  })

  it('whenWhole waits while part of it is still coming, then settles for everyone waiting', async () => {
    setWhole(false)
    const got: string[] = []
    void whenWhole().then(() => got.push('a'))
    void whenWhole().then(() => got.push('b'))
    await new Promise((r) => setTimeout(r, 5))
    expect(got).toEqual([])
    setWhole(true)
    await new Promise((r) => setTimeout(r, 0))
    expect(got.sort()).toEqual(['a', 'b'])
  })
})
