// `firebase/auth` on the situations' stage (D-472, docs/specs/situations.md §4): the person the address names
// (`?person=`, persons.ts, kept for the tab) is signed in from the start; `signInWithPopup` signs in the one named (the owner when the address
// says `signed-out`); signing out leaves no one. Never in a build of the app.
import { memory } from './memory'
import { PERSONS, keepPerson, personKey, personOf, type Person } from './persons'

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
