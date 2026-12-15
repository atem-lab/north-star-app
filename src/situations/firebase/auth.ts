// `firebase/auth` on the situations' stage (D-472, docs/specs/situations.md §4): the person the address names
// (`?person=`, persons.ts, kept for the tab) is signed in from the start; `signInWithPopup` signs in the one named (the owner when the address
// says `signed-out`); signing out leaves no one. Never in a build of the app.
import { memory } from './memory'
import { PERSONS, byEmail, keepPerson, personKey, personOf, type Person } from './persons'

// How the person signed in this tab (D-474): Google's way unless they came by Microsoft (its address not confirmed, as
// Microsoft may leave it) or a link; ways added in Settings join it. Kept for the tab, like the person.
type Ways = { ways: string[]; confirmed: boolean }
const WAYS_KEY = 'situation:ways'
const waysNow = (): Ways => JSON.parse(sessionStorage.getItem(WAYS_KEY) ?? '{"ways":["google.com"],"confirmed":true}') // kit-ok: the stage's own session, dev only
const keepWays = (w: Ways) => sessionStorage.setItem(WAYS_KEY, JSON.stringify(w)) // kit-ok: the stage's own session, dev only
// When this person last signed in, in any tab (a link opened in another tab signs in afresh, which reaches this one).
let authTime = Date.now()
const tabs = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('situation:auth')
tabs?.addEventListener('message', (e: MessageEvent<{ uid: string; at: number }>) => {
  if (auth.currentUser?.uid === e.data.uid) authTime = e.data.at
})

type User = {
  uid: string
  email: string
  displayName: string
  photoURL: null
  emailVerified: boolean
  providerData: { providerId: string }[]
  getIdToken: () => Promise<string>
  getIdTokenResult: () => Promise<{ authTime: string }>
  reload: () => Promise<void>
}
type Next = (u: User | null) => void
const userOf = (p: Person | null): User | null => {
  if (!p) return null
  const w = waysNow()
  return {
    uid: p.uid,
    email: p.email,
    displayName: p.name,
    photoURL: null,
    emailVerified: w.confirmed,
    providerData: w.ways.map((providerId) => ({ providerId })),
    getIdToken: async () => 'situations',
    getIdTokenResult: async () => ({ authTime: new Date(authTime).toUTCString() }),
    reload: async () => void (auth.currentUser && Object.assign(auth.currentUser, { emailVerified: waysNow().confirmed })),
  }
}
const signedInNow = (u: User | null) => {
  authTime = Date.now()
  if (u) tabs?.postMessage({ uid: u.uid, at: authTime })
}

const auth = { currentUser: null as User | null, started: false }
const listeners = new Set<Next>()
function become(u: User | null) {
  auth.currentUser = u
  for (const l of [...listeners]) l(u)
}

export function getAuth() {
  if (!auth.started) {
    auth.started = true
    auth.currentUser = userOf(personOf())
  }
  return auth
}
export const connectAuthEmulator = () => {}
export function onAuthStateChanged(a: typeof auth, next: Next) {
  listeners.add(next)
  const t = setTimeout(() => next(a.currentUser), 0)
  return () => (clearTimeout(t), listeners.delete(next))
}
async function signIn(_a?: unknown, provider?: { providerId?: string }) {
  await memory.answer()
  // The one the address named, or the owner when it named nobody.
  const p = personKey()
  if (p === 'signed-out') keepPerson('owner')
  const microsoft = provider?.providerId === 'microsoft.com'
  keepWays({ ways: [microsoft ? 'microsoft.com' : 'google.com'], confirmed: !microsoft })
  become(userOf(personOf() ?? PERSONS.owner))
  signedInNow(auth.currentUser)
  return { user: auth.currentUser }
}
export const signInWithPopup = signIn
// The stage never leaves the page: a sign-in page "comes back" at once, signed in, and nothing waits on its return.
export const signInWithRedirect = signIn
export const getRedirectResult = async () => null
export const signInWithCredential = signIn
export const reauthenticateWithPopup = async () => (await memory.answer(), signedInNow(auth.currentUser))
export async function linkWithPopup(_u: User, provider: { providerId: string }) {
  await memory.answer()
  const w = waysNow()
  if (w.ways.includes(provider.providerId)) throw refused('auth/provider-already-linked')
  keepWays({ ...w, ways: [...w.ways, provider.providerId] })
  become(userOf(personOf()))
}
// The mail isn't sent; on the stage its link is taken as opened at once, so `reload` reads the address confirmed.
export async function sendEmailVerification() {
  await memory.answer()
  keepWays({ ...waysNow(), confirmed: true })
}
export const signOut = async () => (await memory.answer(), keepPerson('signed-out'), become(null))
export class GoogleAuthProvider {
  static credential = () => ({})
  readonly providerId = 'google.com'
  setCustomParameters() {}
}
// Microsoft's popup (D-474) signs in as Google's does here.
export class OAuthProvider {
  constructor(readonly providerId: string) {}
  setCustomParameters() {}
}

// Sign-in links (D-474): no mail goes out; the link is kept for the tab (one use) and the last one on the window, which
// the landing shows in dev (data/signInDev.ts).
const LINKS = 'situation:links'
const links = (): Record<string, string> => JSON.parse(sessionStorage.getItem(LINKS) ?? '{}') // kit-ok: the stage's own session, dev only
const keepLinks = (l: Record<string, string>) => sessionStorage.setItem(LINKS, JSON.stringify(l)) // kit-ok: the stage's own session, dev only
const refused = (code: string) => Object.assign(new Error(`Firebase: Error (${code}).`), { code })

export async function sendSignInLinkToEmail(_a: typeof auth, email: string, o: { url: string }) {
  await memory.answer()
  const code = memory.newId(24)
  keepLinks({ ...links(), [code]: email })
  const url = new URL(o.url)
  for (const [k, v] of Object.entries({ apiKey: 'situations', oobCode: code, mode: 'signIn', lang: 'en' })) url.searchParams.set(k, v)
  ;(window as { __signInLink?: string }).__signInLink = url.href
}
export const isSignInWithEmailLink = (_a: typeof auth, href: string) => {
  const q = new URL(href).searchParams
  return q.get('mode') === 'signIn' && q.has('oobCode')
}
export async function signInWithEmailLink(_a: typeof auth, email: string, href: string) {
  await memory.answer()
  const code = new URL(href).searchParams.get('oobCode') ?? ''
  const all = links()
  if (!(code in all)) throw refused('auth/invalid-action-code')
  if (all[code] !== email) throw refused('auth/invalid-email')
  delete all[code]
  keepLinks(all)
  // The same person signing in afresh keeps their ways (the link joins them); someone new has the link alone.
  const again = auth.currentUser?.email === email
  keepPerson(`email:${email}`)
  if (!again) keepWays({ ways: ['password'], confirmed: true })
  else if (!waysNow().ways.includes('password')) keepWays({ ...waysNow(), ways: [...waysNow().ways, 'password'] })
  become(userOf(byEmail(email)))
  signedInNow(auth.currentUser)
  return { user: auth.currentUser }
}
