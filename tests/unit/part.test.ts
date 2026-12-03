// A part (state/part.ts, D-458): fetched once, asked for anew after a failure, and a fetch of code that failed says so
// in words a person can read.
import { describe, expect, it, vi } from 'vitest'
import { part } from '../../src/state/part'
import { isChunkError, NOT_FETCHED, NotFetched } from '../../src/state/reload'

const shows = { waits: { as: 'nothing' }, fails: 'nothing' } as const

describe('a part', () => {
  it('is fetched once, and is there at once after', async () => {
    let fetched = 0
    const p = part('test: once', 'opened', async () => ({ n: ++fetched }), shows)
    expect(p.now()).toBeNull()
    expect(await p.load()).toEqual({ n: 1 })
    expect(await p.load()).toEqual({ n: 1 })
    expect(p.now()).toEqual({ n: 1 })
  })

  it('is asked for anew after a fetch that failed', async () => {
    let tries = 0
    const p = part('test: again', 'opened', async () => {
      if (++tries === 1) throw new Error('boom')
      return 'here'
    }, shows)
    await expect(p.load()).rejects.toThrow('boom')
    expect(await p.load()).toBe('here')
  })

  it("says a failed fetch of code in plain words, the browser's own sentence kept as its cause", async () => {
    // The one reload onto a new version (state/reload.ts) has no page to reload here.
    vi.stubGlobal('location', { reload: () => {} })
    const theirs = new TypeError('Failed to fetch dynamically imported module: https://x/assets/a.js')
    const p = part('test: not fetched', 'opened', () => Promise.reject(theirs), shows)
    const e = await p.load().catch((x: unknown) => x)
    expect(e).toBeInstanceOf(NotFetched)
    expect((e as Error).message).toBe(NOT_FETCHED)
    expect((e as Error).cause).toBe(theirs)
    // Still told apart as a fetch of code, so the page's error screen says a new version is out.
    expect(isChunkError(e)).toBe(true)
  })

  it('leaves any other failure as it is', async () => {
    const p = part('test: threw', 'opened', () => Promise.reject(new Error('its own words')), shows)
    await expect(p.load()).rejects.toThrow('its own words')
  })

  it('asked for ahead, a failure only waits', async () => {
    let tries = 0
    const p = part('test: ahead', 'opened', async () => {
      if (++tries === 1) throw new Error('offline')
      return 'here'
    }, shows)
    p.ahead()
    await new Promise((r) => setTimeout(r, 0))
    expect(await p.load()).toBe('here')
  })
})
