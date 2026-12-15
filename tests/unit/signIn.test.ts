// A failed Google sign-in says plain words; turning back from Google's page yourself says nothing (the sweep's 17).
import { beforeEach, describe, expect, it, vi } from 'vitest'

// A live build's way (dev signs in by the window, sign-in.md §8).
vi.stubEnv('DEV', false)

// The tab's session, as a browser has it (Node may have none).
const session = new Map<string, string>()
vi.stubGlobal('sessionStorage', {
  getItem: (k: string) => session.get(k) ?? null,
  setItem: (k: string, v: string) => void session.set(k, v),
  removeItem: (k: string) => void session.delete(k),
})

const popup = vi.fn()
const out = vi.fn()
const leave = vi.fn(async () => {})
vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: class {
    params: Record<string, string> = {}
    setCustomParameters(p: Record<string, string>) {
      this.params = p
    }
  },
  onAuthStateChanged: vi.fn(),
  signInWithCredential: vi.fn(),
  signInWithRedirect: (...a: unknown[]) => popup(...a),
  getRedirectResult: vi.fn(async () => null),
  signOut: (...a: unknown[]) => out(...a),
}))
vi.mock('../../src/data/firebase', () => ({ firebase: { auth: {} }, isDemo: false, useEmulators: false }))
vi.mock('../../src/data/presence', () => ({ leavePresence: () => leave() }))

const { signOut, takeAwayNext } = await import('../../src/data/auth')
const { signInWithGoogle } = await import('../../src/data/signInWays')
const failWith = (code: string) => popup.mockRejectedValueOnce(Object.assign(new Error(`Firebase: Error (${code}).`), { code }))

describe('signInWithGoogle', () => {
  beforeEach(() => popup.mockReset())

  it('always asks Google for its account list, so a wrong account can be changed', async () => {
    popup.mockResolvedValueOnce({})
    await signInWithGoogle()
    expect(popup.mock.calls[0][1]).toMatchObject({ params: { prompt: 'select_account' } })
  })

  it('says nothing when the person turns back from Google', async () => {
    failWith('auth/redirect-cancelled-by-user')
    await expect(signInWithGoogle()).resolves.toBeUndefined()
    failWith('auth/popup-closed-by-user')
    await expect(signInWithGoogle()).resolves.toBeUndefined()
  })

  it('keeps where to go on to across Google\'s page, taken once when back (D-493)', async () => {
    popup.mockResolvedValueOnce({})
    await signInWithGoogle('/workspaces/w1?focus=p1')
    expect(takeAwayNext()).toBe('/workspaces/w1?focus=p1')
    expect(takeAwayNext()).toBeUndefined()
  })

  it('forgets it when the page could not be opened', async () => {
    failWith('auth/network-request-failed')
    await expect(signInWithGoogle('/workspaces/w1')).rejects.toThrow(/connection/)
    expect(takeAwayNext()).toBeUndefined()
  })

  it('says a blocked popup or no connection in plain words', async () => {
    failWith('auth/popup-blocked')
    await expect(signInWithGoogle()).rejects.toThrow(/Allow pop-ups/)
    failWith('auth/network-request-failed')
    await expect(signInWithGoogle()).rejects.toThrow(/connection/)
  })

  it('passes anything else on as it is', async () => {
    failWith('auth/internal-error')
    await expect(signInWithGoogle()).rejects.toThrow('auth/internal-error')
  })
})

describe('signOut', () => {
  it('leaves presence first: after it the rules refuse the write (the sweep\'s 22)', async () => {
    await signOut()
    expect(leave.mock.invocationCallOrder[0]).toBeLessThan(out.mock.invocationCallOrder[0])
  })
})
