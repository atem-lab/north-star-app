import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signOut as fbSignOut,
  type User,
} from './backend/auth'
import { create } from 'zustand'
import { firebase, useEmulators } from './firebase'
import { noted } from '../state/loads'
import { presenceCode, signInCode } from './data.parts'
import { SESSION_KEY, keepSession, readSession } from '../state/local'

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

// An account made by our own link has no provider of Firebase's (D-537): the link is its way.
const waysOf = (u: User): Way[] => {
  const ways = [...new Set((u.providerData ?? []).map((p) => WAY_OF[p.providerId]).filter((w): w is Way => !!w))]
  return ways.length || !u.email ? ways : ['email']
}

const userOf = (u: User | null): AuthUser | null =>
  u && {
    id: u.uid,
    email: u.email,
    name: u.displayName,
    photoURL: u.photoURL,
    ways: waysOf(u),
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

// The address opened is a sign-in link: Firebase's own parameters on it, or our mail's `?signin=<code>` alone (D-504).
const linkHere = () => {
  if (typeof location === 'undefined') return false
  const q = new URLSearchParams(location.search)
  return (q.get('mode') === 'signIn' && q.has('oobCode')) || q.has('signin')
}
// The code of our own link (D-537), which our server takes; null for one of Firebase's.
export const ownCode = (href: string): string | null => {
  const code = new URL(href).searchParams.get('signin')
  return code?.startsWith('ns_') ? code : null
}
// Our mail's short link made whole again as Firebase's: its public key and the mode put back beside the code.
function wholeLink(href: string): string {
  const url = new URL(href)
  const code = url.searchParams.get('signin')
  const apiKey = firebase?.app.options.apiKey
  if (!code || !apiKey || ownCode(href)) return href
  url.searchParams.delete('signin')
  url.searchParams.set('apiKey', apiKey)
  url.searchParams.set('oobCode', code)
  url.searchParams.set('mode', 'signIn')
  return url.href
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

// Who is signed in (the refactor's C1): one store, one listener for every page and component that asks. Nothing starts
// when imported: boot starts it after Firebase (src/app/boot.ts), and until Firebase says, it is loading.
export const useAuthStore = create<Auth>(() => ({ isLoading: true, user: null, error: null }))

let started = false
export function startAuth() {
  if (started || !firebase) return
  started = true
  if (linkHere()) {
    linkHref = wholeLink(location.href)
    void finishLinkSignIn()
  }
  // Back from a sign-in page: what went wrong, if it did, is read by the sign-in ways' code (signInWays.ts).
  if (readSession(SESSION_KEY.signInAway) !== null) void signInCode.load().then((m) => m.cameBack(), noted('reading how a sign-in page went'))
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
  return firebase ? state : NOBODY
}

type Away = { next?: string }

// Back from a sign-in page: where it was going on to, taken once (the page after signing in, App.tsx).
export function takeAwayNext(): string | undefined {
  const raw = readSession(SESSION_KEY.signInAway)
  if (raw === null) return undefined
  keepSession(SESSION_KEY.signInAway, null)
  try {
    return (JSON.parse(raw) as Away).next || undefined
  } catch {
    return undefined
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
