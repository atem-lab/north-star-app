// `firebase/auth` in memory (D-494; first the situations' stage's, D-472): the person the page's session names is
// signed in from the start (`person`: a uid, `email:<address>` for one who came by a link, or `signed-out`); signing in
// by a provider signs in the first of the page's people when no one is signed in; signing out leaves no one.
import { memory, type Person } from './memory'

const session = () => memory.host.session
const people = () => memory.host.people
// Someone signed in by a link (D-474): the person with that address, or a new one named after it.
const byEmail = (email: string): Person =>
  people().find((p) => p.email === email) ?? { uid: `e-${email.replace(/[^a-z0-9]/gi, '-')}`, name: email.split('@')[0], email }
const keepPerson = (p: string) => session().set('person', p)
function personOf(): Person | null {
  const p = session().get('person')
  if (!p || p === 'signed-out') return null
  if (p.startsWith('email:')) return byEmail(p.slice(6))
  return people().find((x) => x.uid === p) ?? null
}

// How the person signed in this tab (D-474): Google's way unless they came by Microsoft (its address not confirmed, as
// Microsoft may leave it) or a link; ways added in Settings join it. Kept for the tab, like the person.
type Ways = { ways: string[]; confirmed: boolean }
const waysNow = (): Ways => JSON.parse(session().get('ways') ?? '{"ways":["google.com"],"confirmed":true}')
const keepWays = (w: Ways) => session().set('ways', JSON.stringify(w))
// When this person last signed in, in any tab (a link opened in another tab signs in afresh, which reaches this one).
let authTime = Date.now()
const tabs = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('memory:auth')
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
    getIdToken: async () => 'memory',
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
  // The one the session names, or the page's first person when it names no one.
  if (!personOf() && people()[0]) keepPerson(people()[0].uid)
  const microsoft = provider?.providerId === 'microsoft.com'
  keepWays({ ways: [microsoft ? 'microsoft.com' : 'google.com'], confirmed: !microsoft })
  become(userOf(personOf()))
  signedInNow(auth.currentUser)
  return { user: auth.currentUser }
}
export const signInWithPopup = signIn
// Memory never leaves the page: a sign-in page "comes back" at once, signed in, and nothing waits on its return.
export const signInWithRedirect = signIn
export const getRedirectResult = async () => null
export const signInWithCredential = signIn
// Our own link's token (D-537), as memory's useSignInLink makes it: the address. The account has no way of Firebase's.
export async function signInWithCustomToken(_a: typeof auth, email: string) {
  await memory.answer()
  keepPerson(`email:${email}`)
  keepWays({ ways: [], confirmed: true })
  become(userOf(byEmail(email)))
  signedInNow(auth.currentUser)
  return { user: auth.currentUser }
}
export const reauthenticateWithPopup = async () => (await memory.answer(), signedInNow(auth.currentUser))
export async function linkWithPopup(_u: User, provider: { providerId: string }) {
  await memory.answer()
  const w = waysNow()
  if (w.ways.includes(provider.providerId)) throw refused('auth/provider-already-linked')
  keepWays({ ...w, ways: [...w.ways, provider.providerId] })
  become(userOf(personOf()))
}
// The mail isn't sent; in memory its link is taken as opened at once, so `reload` reads the address confirmed.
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
const links = (): Record<string, string> => JSON.parse(session().get('links') ?? '{}')
const keepLinks = (l: Record<string, string>) => session().set('links', JSON.stringify(l))
const refused = (code: string) => Object.assign(new Error(`Firebase: Error (${code}).`), { code })

export async function sendSignInLinkToEmail(_a: typeof auth, email: string, o: { url: string }) {
  await memory.answer()
  const code = memory.newId(24)
  keepLinks({ ...links(), [code]: email })
  const url = new URL(o.url)
  for (const [k, v] of Object.entries({ apiKey: 'memory', oobCode: code, mode: 'signIn', lang: 'en' })) url.searchParams.set(k, v)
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
