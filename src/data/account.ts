// What only Settings and the backoffice ask of the account: Google's sign-in again, and deleting the account. Apart from
// auth.ts, so the landing's first load doesn't carry them.
import { GoogleAuthProvider, reauthenticateWithPopup, signOut as fbSignOut } from 'firebase/auth'
import { ACCOUNT_DELETE_MS } from '../ui/foundation/feel'
import { callFunction, firebase, useEmulators } from './firebase'
import { SIGN_IN_SAYS } from './auth'

// Google's sign-in again, for what a function takes only from a sign-in of the last hour (deleting the account, the
// backoffice's changes, D-434); on the emulators a fresh token is enough.
export async function freshSignIn(otherAccount = "That's a different Google account.", failed = 'Sign in with Google to confirm.') {
  const user = firebase?.auth.currentUser
  if (!firebase || !user) throw new Error('Sign in first.')
  if (!useEmulators) {
    try {
      const google = new GoogleAuthProvider()
      if (user.email) google.setCustomParameters({ login_hint: user.email })
      await reauthenticateWithPopup(user, google)
    } catch (e) {
      const code = (e as { code?: string }).code ?? ''
      if (code === 'auth/user-mismatch') throw new Error(otherAccount)
      throw new Error(SIGN_IN_SAYS[code] ?? failed)
    }
  }
  await user.getIdToken(true)
}

// Deletes the account and what only its owner could see (D-432, functions/src/account.ts). Google's window comes first: the
// function takes only a sign-in of the last few minutes. Signed out at the end, the account being gone.
export async function deleteAccount() {
  const user = firebase?.auth.currentUser
  if (!firebase || !user) return
  await freshSignIn("That's a different Google account. Sign in with the one you want to delete.", 'Your account was not deleted. Sign in with Google to confirm.')
  await callFunction('deleteAccount', {}, "The account couldn't be deleted. Try again.", { timeout: ACCOUNT_DELETE_MS })
  await fbSignOut(firebase.auth)
}
