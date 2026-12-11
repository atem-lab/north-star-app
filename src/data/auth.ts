import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth'
import { create } from 'zustand'
import { firebase, isDemo, useEmulators } from './firebase'
import { noted } from '../state/loads'
import { presenceCode, signInCode } from './data.parts'

// A way in (D-474): Firebase's `google.com`, `microsoft.com`, and `password` for the email link (no password is ever set).
export type Way = 'google' | 'microsoft' | 'email'
const WAY_OF: Record<string, Way> = { 'google.com': 'google', 'microsoft.com': 'microsoft', password: 'email', emailLink: 'email' }
export const WAY_NAME: Record<Way, string> = { google: 'Google', microsoft: 'Microsoft', email: 'a link by email' }

export type AuthUser = {
  id: string
  email: string | null
  name: string | null
  photoURL: string | null
  // How this account signs in, and whether its address is confirmed (Microsoft may leave it not, D-474).
  ways?: Way[]
  confirmed?: boolean
}

type Auth = {
  isLoading: boolean
  user: AuthUser | null
  error: { message: string } | null
  // Someone signed out in this page (C2): the page they were on is not remembered as where to go after signing in.
  signedOut?: boolean
  // A sign-in link was opened where its address isn't kept: the landing asks which it was (D-474).
  linkNeedsAddress?: boolean
}

const userOf = (u: User | null): AuthUser | null =>
  u && {
    id: u.uid,
    email: u.email,
    name: u.displayName,
    photoURL: u.photoURL,
    ways: [...new Set((u.providerData ?? []).map((p) => WAY_OF[p.providerId]).filter((w): w is Way => !!w))],
    confirmed: u.emailVerified,
  }

// The person as Firebase has them now: after adding a way, or a confirmed address read again (D-474).
export function refreshUser() {
  const u = firebase?.auth.currentUser
  if (u) useAuthStore.setState({ user: userOf(u) })
}

// The ways in this build offers (D-474): Google always; Microsoft and the email link once switched on in Firebase
// (docs/specs/sign-in.md §6), named in `VITE_SIGN_IN_WAYS` (`google,microsoft,email`).
export const WAYS = new Set((import.meta.env.VITE_SIGN_IN_WAYS ?? 'google').split(','))

// The address opened is a sign-in link (Firebase's own parameters on it).
const linkHere = () => {
  if (typeof location === 'undefined') return false
  const q = new URLSearchParams(location.search)
  return q.get('mode') === 'signIn' && q.has('oobCode')
}
// While a link is being used, the listener's first "nobody" is not the answer: sign-in stays loading until it's done.
let finishing = false
let linkHref = ''

// Uses the link the page was opened with, by `email` or the address kept in this browser.
export async function finishLinkSignIn(email?: string) {
  finishing = true
  useAuthStore.setState({ isLoading: true, error: null, linkNeedsAddress: false })
  try {
    await (await signInCode.load()).finishLink(linkHref, email)
  } catch (e) {
    // No address here, or a wrong one typed: the question stays (with why, for the wrong one).
    const needs = ['NeedsAddress', 'WrongAddress'].includes((e as Error).name)
    // Whoever was signed in already stays so.
    useAuthStore.setState({ isLoading: false, user: userOf(firebase?.auth.currentUser ?? null), linkNeedsAddress: needs, error: (e as Error).name === 'NeedsAddress' ? null : { message: (e as Error).message } })
  } finally {
    finishing = false
  }
}

// The onboarding's demo realm (demo.html, D-315): a made-up person, the made-up workspace's owner, never a Firebase user.
const DEMO: Auth = { isLoading: false, user: { id: 'demo', email: null, name: 'You', photoURL: null }, error: null }

// Who is signed in (the refactor's C1): one store, one listener for every page and component that asks. Nothing starts
// when imported: boot starts it after Firebase (src/app/boot.ts), and until Firebase says, it is loading.
export const useAuthStore = create<Auth>(() => ({ isLoading: true, user: null, error: null }))

let started = false
export function startAuth() {
  if (started || !firebase) return
  started = true
  if (linkHere()) {
    linkHref = location.href
    void finishLinkSignIn()
  }
  onAuthStateChanged(
    firebase.auth,
    (u) =>
      (!finishing || u) &&
      useAuthStore.setState((was) => ({
        isLoading: false,
        error: null,
        user: userOf(u),
        signedOut: !u && !!was.user,
      })),
    (e) => useAuthStore.setState({ isLoading: false, user: null, error: { message: e.message } }),
  )
}

// No Firebase (not configured): nobody, and nothing to wait for.
const NOBODY: Auth = { isLoading: false, user: null, error: null }

export function useAuth(): Auth {
  const state = useAuthStore()
  return isDemo ? DEMO : firebase ? state : NOBODY
}

// What a failed sign-in says, in plain words. Closing the popup yourself is no error: nothing is said.
export const SIGN_IN_SAYS: Record<string, string | null> = {
  'auth/popup-closed-by-user': null,
  'auth/cancelled-popup-request': null,
  'auth/user-cancelled': null,
  'auth/popup-blocked': 'The sign-in window was blocked. Allow pop-ups for this site and try again.',
  'auth/network-request-failed': 'Could not reach Google. Check your connection and try again.',
}

// Google sign-in (D-011). A popup keeps the page and its router state intact. Throws only what's worth saying.
export async function signInWithGoogle() {
  if (!firebase) return
  try {
    // Always Google's account list: without it Google takes the account it used last, so someone who signed in
    // with the wrong one could never pick another, even after signing out.
    const google = new GoogleAuthProvider()
    google.setCustomParameters({ prompt: 'select_account' })
    await signInWithPopup(firebase.auth, google)
  } catch (e) {
    const code = (e as { code?: string }).code ?? ''
    if (!(code in SIGN_IN_SAYS)) throw e
    const says = SIGN_IN_SAYS[code]
    if (says) throw new Error(says)
  }
}

// Emulator only: sign in as a fake Google user. The auth emulator accepts unsigned ID tokens.
export async function signInAsTestUser(name: string) {
  if (!firebase || !useEmulators) return
  const slug = name.toLowerCase()
  const idToken = JSON.stringify({ sub: `test-${slug}`, email: `${slug}@example.com`, email_verified: true, name })
  await signInWithCredential(firebase.auth, GoogleAuthProvider.credential(idToken))
}

export async function signOut() {
  if (!firebase) return
  // Presence is a signed-in page's code (D-451): whoever signs out has it already. Taking it away is a courtesy to the
  // others (the server takes it away itself when the tab goes): if that fails, or its code can't be fetched, signing
  // out still happens.
  await presenceCode
    .load()
    .then((m) => m.leavePresence())
    .catch(noted('taking your presence away on signing out'))
  return fbSignOut(firebase.auth)
}
