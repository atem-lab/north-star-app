import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut as fbSignOut,
} from 'firebase/auth'
import { create } from 'zustand'
import { firebase, isDemo, useEmulators } from './firebase'
import { noted } from '../state/loads'
import { presenceCode } from './data.parts'

export type AuthUser = { id: string; email: string | null; name: string | null; photoURL: string | null }

type Auth = {
  isLoading: boolean
  user: AuthUser | null
  error: { message: string } | null
  // Someone signed out in this page (C2): the page they were on is not remembered as where to go after signing in.
  signedOut?: boolean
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
  onAuthStateChanged(
    firebase.auth,
    (u) =>
      useAuthStore.setState((was) => ({
        isLoading: false,
        error: null,
        user: u && { id: u.uid, email: u.email, name: u.displayName, photoURL: u.photoURL },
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
