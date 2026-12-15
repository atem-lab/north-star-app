// What only Settings and the backoffice ask of the account: signing in again, and deleting the account. Apart from
// auth.ts, so the landing's first load doesn't carry them.
import { signOut as fbSignOut } from './backend/auth'
import { ACCOUNT_DELETE_MS } from '../ui/foundation/feel'
import { callFunction, firebase, useEmulators } from './firebase'
import { useAuthStore, WAY_NAME } from './auth'
import { signInCode } from './data.parts'

// Signing in again the way this person signs in (D-474: Google's or Microsoft's window, else a link by email), for what
// a function takes only from a sign-in of the last minutes (deleting the account, the backoffice's changes, keys:
// D-434); on the emulators a fresh token is enough. `onLink` hears that a link was sent and how to stop waiting for it.
export async function freshSignIn(o: { failed?: string; onLink?: (email: string, stop: () => void) => void } = {}) {
  const user = firebase?.auth.currentUser
  if (!firebase || !user) throw new Error('Sign in first.')
  if (!useEmulators) {
    const m = await signInCode.load()
    const way = m.againWay(useAuthStore.getState().user?.ways)
    if (way === 'email') {
      const stop = new AbortController()
      o.onLink?.(user.email ?? '', () => stop.abort())
      await m.againByLink(stop.signal)
    } else await m.againByPopup(way, o.failed ?? `Sign in with ${WAY_NAME[way]} to confirm.`)
  }
  await user.getIdToken(true)
}

// How signing in again goes for this person, in words (the confirm's last line).
export const againSays = (): string => {
  const ways = useAuthStore.getState().user?.ways ?? []
  return ways.includes('google') || ways.includes('microsoft') || !ways.length
    ? `you'll sign in with ${WAY_NAME[ways.includes('google') || !ways.length ? 'google' : 'microsoft']} again`
    : 'we’ll email you a link to open'
}

// Deletes the account and what only its owner could see (D-432, functions/src/account.ts). Signing in again comes first:
// the function takes only a sign-in of the last few minutes. Signed out at the end, the account being gone.
export async function deleteAccount(onLink?: (email: string, stop: () => void) => void) {
  const user = firebase?.auth.currentUser
  if (!firebase || !user) return
  await freshSignIn({ failed: 'Your account was not deleted. Sign in again to confirm.', onLink })
  await callFunction('deleteAccount', {}, "The account couldn't be deleted. Try again.", { timeout: ACCOUNT_DELETE_MS })
  await fbSignOut(firebase.auth)
}
