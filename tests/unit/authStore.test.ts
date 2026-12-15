// Who is signed in is one store with one listener (the refactor's C1): however many places read it, Firebase is asked
// once, when boot starts it.
import { describe, expect, it, vi } from 'vitest'

let told: ((u: unknown) => void) | null = null
const listen = vi.fn((_auth: unknown, next: (u: unknown) => void) => {
  told = next
  return () => {}
})
vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: class {},
  onAuthStateChanged: (...a: [unknown, (u: unknown) => void]) => listen(...a),
  signInWithCredential: vi.fn(),
  signInWithRedirect: vi.fn(),
  getRedirectResult: vi.fn(async () => null),
  signOut: vi.fn(),
}))
vi.mock('../../src/data/firebase', () => ({ firebase: { auth: {} }, isDemo: false, useEmulators: false }))
vi.mock('../../src/data/presence', () => ({ leavePresence: async () => {} }))

const { startAuth, useAuthStore } = await import('../../src/data/auth')

describe('who is signed in', () => {
  it('is loading until Firebase says, then the person; one listener however often it is started', () => {
    expect(useAuthStore.getState().isLoading).toBe(true)
    startAuth()
    startAuth()
    expect(listen).toHaveBeenCalledTimes(1)
    told!({ uid: 'u1', email: 'a@b.c', displayName: 'Sam', photoURL: null })
    expect(useAuthStore.getState()).toMatchObject({ isLoading: false, user: { id: 'u1', name: 'Sam' }, error: null })
    told!(null)
    // Signed out here: the page they were on is not where signing in goes next.
    expect(useAuthStore.getState()).toMatchObject({ isLoading: false, user: null, signedOut: true })
    told!({ uid: 'u1', email: null, displayName: null, photoURL: null })
    expect(useAuthStore.getState().signedOut).toBe(false)
  })
})
