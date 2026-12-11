// Faults at the doors (D-472, docs/specs/situations.md §3): a situation's conditions made true where everything
// passes, in dev only. Each kind of door honours a fault named for it and nothing else.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { faultAt, faultPoint, faulty, faultyListen, parseFault, setFaults } from '../../src/situations/faults'
import { part } from '../../src/state/part'
import { request } from '../../src/state/net'
import { isOffline } from '../../src/state/reload'

const shows = { waits: { as: 'nothing' }, fails: 'says' } as const

afterEach(() => {
  setFaults([])
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('a fault as written in the address', () => {
  it('reads door, name and how, a name with colons and a wait', () => {
    expect(parseFault('code:backoffice:offline')).toEqual({ door: 'code', name: 'backoffice', how: 'offline' })
    expect(parseFault('call:function: setOwnKey:slow:4000')).toEqual({ door: 'call', name: 'function: setOwnKey', how: 'slow', ms: 4000 })
    expect(parseFault('listen:rtdb:/presence:fails')).toEqual({ door: 'listen', name: 'rtdb:/presence', how: 'fails' })
  })
  it('drops what is not a fault', () => {
    expect(parseFault('code:backoffice')).toBeNull()
    expect(parseFault('nowhere:x:fails')).toBeNull()
    expect(parseFault('code::fails')).toBeNull()
  })
  it('matches a part of the door’s name, at that door only', () => {
    setFaults([{ door: 'listen', name: 'cards', how: 'fails' }])
    expect(faultAt('listen', 'workspaces/w1/cards')).not.toBeNull()
    expect(faultAt('read', 'workspaces/w1/cards')).toBeNull()
    expect(faultAt('listen', 'workspaces/w1/pieces')).toBeNull()
  })
})

describe('the doors', () => {
  it('code: a part offline fails as offline, without a reload', async () => {
    setFaults([{ door: 'code', name: 'situations test part', how: 'offline' }])
    const reload = vi.fn()
    vi.stubGlobal('location', { reload, search: '' })
    const p = part('situations test part', 'opened', () => Promise.resolve(1), shows)
    const got = await p.load().catch((e) => e)
    expect(isOffline(got)).toBe(true)
    expect(reload).not.toHaveBeenCalled()
  })

  it('code: slow comes, late', async () => {
    vi.useFakeTimers()
    setFaults([{ door: 'code', name: 'situations slow part', how: 'slow', ms: 500 }])
    const p = part('situations slow part', 'opened', () => Promise.resolve('here'), shows)
    let got: string | null = null
    void p.load().then((m) => (got = m))
    await vi.advanceTimersByTimeAsync(400)
    expect(got).toBeNull()
    await vi.advanceTimersByTimeAsync(200)
    expect(got).toBe('here')
  })

  it('fetch: a fault fails the request; another name goes through', async () => {
    const fetch = vi.fn(async () => new Response('ok'))
    vi.stubGlobal('fetch', fetch)
    setFaults([{ door: 'fetch', name: 'openai', how: 'fails' }])
    await expect(request('openai')('https://x')).rejects.toThrow()
    expect(fetch).not.toHaveBeenCalled()
    await request('claude')('https://x')
    expect(fetch).toHaveBeenCalledOnce()
  })

  it('a write refused says what the rules say', async () => {
    setFaults([{ door: 'write', name: 'cards', how: 'refused' }])
    const e = await faulty('write', 'a batch: workspaces/w1/cards workspaces/w1/places', () => Promise.resolve()).catch((e) => e)
    expect(e.code).toBe('permission-denied')
  })

  it('a call fails with no words of its own, so the caller’s are said', async () => {
    setFaults([{ door: 'call', name: 'setOwnKey', how: 'fails' }])
    const e = await faulty('call', 'function: setOwnKey', () => Promise.resolve()).catch((e) => e)
    expect(e.message).toBe('')
  })

  it('listen: fails as it starts, starts late, or never answers', async () => {
    vi.useFakeTimers()
    const start = vi.fn(() => () => {})
    const fail = vi.fn()
    setFaults([{ door: 'listen', name: 'cards', how: 'fails' }])
    faultyListen('workspaces/w1/cards', start, fail)
    await vi.advanceTimersByTimeAsync(0)
    expect(fail).toHaveBeenCalledOnce()
    expect(start).not.toHaveBeenCalled()

    setFaults([{ door: 'listen', name: 'cards', how: 'slow', ms: 300 }])
    faultyListen('workspaces/w1/cards', start, fail)
    await vi.advanceTimersByTimeAsync(299)
    expect(start).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(start).toHaveBeenCalledOnce()

    setFaults([])
    faultyListen('workspaces/w1/cards', start, fail)
    expect(start).toHaveBeenCalledTimes(2)
  })

  it('throw: a named place throws while drawing; others don’t', () => {
    setFaults([{ door: 'throw', name: 'curtain', how: 'throws' }])
    expect(() => faultPoint('curtain')).toThrow()
    expect(() => faultPoint('shell')).not.toThrow()
  })
})
