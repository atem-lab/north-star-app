// Opening our own sign-in link in the browser (D-537, src/data/signInWays.ts): the server takes the code, its token signs in.
import { beforeEach, expect, it, vi } from 'vitest'

const callFunction = vi.fn()
const signInWithCustomToken = vi.fn()
const signInWithEmailLink = vi.fn()
vi.mock('../../src/data/firebase', () => ({ firebase: { auth: { currentUser: null }, app: { options: { apiKey: 'k' } } }, useEmulators: false, callFunction }))
vi.mock('../../src/data/backend/auth', () => ({ signInWithCustomToken, signInWithEmailLink, isSignInWithEmailLink: (_: unknown, h: string) => h.includes('oobCode='), GoogleAuthProvider: class {}, OAuthProvider: class {}, onAuthStateChanged: vi.fn() }))

const store = new Map<string, string>()
const replaced: string[] = []
beforeEach(() => {
  store.clear()
  replaced.length = 0
  vi.clearAllMocks()
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) })
  vi.stubGlobal('location', { href: LINK, origin: 'https://x.test' })
  vi.stubGlobal('history', { state: null, replaceState: (_: unknown, __: string, u: string) => void replaced.push(u) })
})
const LINK = 'https://x.test/workspaces?focus=p&signin=ns_abc'
const { finishLink } = await import('../../src/data/signInWays')
const { ownCode } = await import('../../src/data/auth')
const refused = (message: string, why?: string) => new Error(message, { cause: { details: { why } } })

it('signs in with the server’s token and leaves no code in the address', async () => {
  callFunction.mockResolvedValue({ token: 'T' })
  expect(await finishLink(LINK, ' sam@example.com ')).toBe(true)
  expect(callFunction.mock.calls[0].slice(0, 2)).toEqual(['useSignInLink', { code: 'ns_abc', email: 'sam@example.com' }])
  expect(signInWithCustomToken).toHaveBeenCalledWith(expect.anything(), 'T')
  expect(signInWithEmailLink).not.toHaveBeenCalled()
  expect(replaced).toEqual(['/workspaces?focus=p'])
})
it('asks for the address when none is kept, and again when it was wrong', async () => {
  await expect(finishLink(LINK)).rejects.toMatchObject({ name: 'NeedsAddress' })
  expect(callFunction).not.toHaveBeenCalled()
  callFunction.mockRejectedValue(refused('no', 'wrong'))
  await expect(finishLink(LINK, 'not@example.com')).rejects.toMatchObject({ name: 'WrongAddress' })
})
it('says the server’s own words for a link used or too old', async () => {
  callFunction.mockRejectedValue(refused('This link has been used or is too old. Send a new one.'))
  await expect(finishLink(LINK, 'sam@example.com')).rejects.toThrow(/used or is too old/)
  expect(signInWithCustomToken).not.toHaveBeenCalled()
})
it('still opens Firebase’s own link (dev and the emulators)', async () => {
  expect(ownCode('https://x.test/?signin=AbC123')).toBeNull()
  expect(await finishLink('https://x.test/?oobCode=AbC123&mode=signIn&apiKey=k', 'sam@example.com')).toBe(true)
  expect(signInWithEmailLink).toHaveBeenCalled()
})
