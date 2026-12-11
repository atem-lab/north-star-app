// The ways in besides Google's (D-474): what a failure says, the kept address and the link taken off the address.
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../src/data/firebase', () => ({ firebase: null }))

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  })
})

describe('sign-in ways', async () => {
  const { saysOf, keptAddress, withoutLink, NeedsAddress } = await import('../../src/data/signInWays')
  const { KEY } = await import('../../src/state/local')

  it('says nothing for a closed popup, our words for a used link, the fallback otherwise', () => {
    expect(saysOf({ code: 'auth/popup-closed-by-user' }, 'x')).toBeNull()
    expect(saysOf({ code: 'auth/invalid-action-code' }, 'x')?.message).toMatch(/used or is too old/)
    expect(saysOf({ code: 'auth/whatever' }, 'fallback')?.message).toBe('fallback')
    expect(saysOf(new NeedsAddress(), 'x')?.message).toMatch(/Which address/)
  })

  it('keeps the address a day at most', () => {
    const now = Date.now()
    store.set(KEY.signInEmail, JSON.stringify({ email: 'sam@example.com', at: now }))
    expect(keptAddress(now + 60_000)).toBe('sam@example.com')
    expect(keptAddress(now + 25 * 3_600_000)).toBeNull()
  })

  it('takes the link off the address and keeps the rest', () => {
    expect(withoutLink('https://x.test/workspaces/a?focus=p&apiKey=k&oobCode=c&mode=signIn&lang=en#h')).toBe('/workspaces/a?focus=p#h')
  })
})
