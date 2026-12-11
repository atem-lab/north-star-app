// `firebase/auth` on the situations' stage (D-472, docs/specs/situations.md §4): the person the address names
// (`?person=`, persons.ts, kept for the tab) is signed in from the start; `signInWithPopup` signs in the one named (the owner when the address
// says `signed-out`); signing out leaves no one. Never in a build of the app.
import { memory } from './memory'
import { PERSONS, byEmail, keepPerson, personKey, personOf, type Person } from './persons'

type User = { uid: string; email: string; displayName: string; photoURL: null; getIdToken: () => Promise<string> }
type Next = (u: User | null) => void
const userOf = (p: Person | null): User | null => p && { uid: p.uid, email: p.email, displayName: p.name, photoURL: null, getIdToken: async () => 'situations' }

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
async function signIn() {
  await memory.answer()
  // The one the address named, or the owner when it named nobody.
  const p = personKey()
  if (p === 'signed-out') keepPerson('owner')
  become(userOf(personOf() ?? PERSONS.owner))
  return { user: auth.currentUser }
}
export const signInWithPopup = signIn
export const signInWithCredential = signIn
export const reauthenticateWithPopup = () => memory.answer()
export const signOut = async () => (await memory.answer(), keepPerson('signed-out'), become(null))
export class GoogleAuthProvider {
  static credential = () => ({})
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
  keepPerson(`email:${email}`)
  become(userOf(byEmail(email)))
  return { user: auth.currentUser }
}
