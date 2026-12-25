// The ways in (D-474, docs/specs/sign-in.md): Google's and Microsoft's pages in this tab (D-493) and a link sent by email. A part
// (`signInCode`, data.parts.ts), so the landing's first load carries only its buttons; asked for ahead when the landing
// is idle, on pointing at a way, and at once at boot when the address holds a sign-in link (auth.ts).
import {
  GoogleAuthProvider,
  OAuthProvider,
  getRedirectResult,
  isSignInWithEmailLink,
  linkWithPopup,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendSignInLinkToEmail,
  signInWithCustomToken,
  signInWithEmailLink,
  signInWithPopup,
  signInWithRedirect,
  type AuthProvider,
} from './backend/auth'
import { callFunction, firebase, useEmulators } from './firebase'
import { backendChosen } from './backend/choose'
import { noted } from '../state/loads'
import { KEY, SESSION_KEY, keepSession, readLocalJson, keepLocal, readSession } from '../state/local'
import { ownCode, refreshUser, useAuthStore, type Way } from './auth'
import { SIGN_IN_AGAIN_POLL_MS, SIGN_IN_LINK_KEPT_MS } from '../ui/foundation/feel'

// What a failed sign-in says, in plain words. Going back from Google's page yourself is no error: nothing is said.
export const SIGN_IN_SAYS: Record<string, string | null> = {
  'auth/popup-closed-by-user': null,
  'auth/cancelled-popup-request': null,
  'auth/user-cancelled': null,
  'auth/redirect-cancelled-by-user': null,
  'auth/popup-blocked': 'The sign-in window was blocked. Allow pop-ups for this site and try again.',
  'auth/network-request-failed': 'Could not reach Google. Check your connection and try again.',
}

// What a failed sign-in by Microsoft or a link says, in plain words (Google's in auth.ts: closing a popup says nothing).
export const LINK_SAYS: Record<string, string> = {
  'auth/invalid-action-code': 'This link has been used or is too old. Send a new one.',
  'auth/expired-action-code': 'This link has been used or is too old. Send a new one.',
  'auth/invalid-email': 'That address doesn’t look right.',
  'auth/missing-email': 'Type the address the link was sent to.',
  'auth/quota-exceeded': 'Too many links were sent just now. Try again later.',
  'auth/too-many-requests': 'Too many tries just now. Try again later.',
  'auth/operation-not-allowed': 'This way in isn’t switched on yet.',
  'auth/credential-already-in-use': 'That account already opens another North Star account.',
  'auth/provider-already-linked': 'This way is already added.',
  'auth/user-mismatch': 'That’s a different account. Use the one you’re signed in with.',
  'auth/account-exists-with-different-credential': 'You’ve signed in with this address another way before (Google, or a link by email). Use that way, then you can add Microsoft in Settings.',
}

// A failure as the person reads it: nothing for a popup they closed, our words for what we know, else `fallback`.
export function saysOf(e: unknown, fallback: string): Error | null {
  const code = (e as { code?: string }).code ?? ''
  if (code in SIGN_IN_SAYS) return SIGN_IN_SAYS[code] ? new Error(SIGN_IN_SAYS[code]!) : null
  if (code in LINK_SAYS) return new Error(LINK_SAYS[code])
  if (e instanceof NeedsAddress || e instanceof ServerSaid) return e
  return new Error(fallback)
}
const fail = (e: unknown, fallback: string) => {
  const said = saysOf(e, fallback)
  if (said) throw said
}

// Signing in by Google's or Microsoft's page in this same tab (D-493, as Jira and Slack do): the tab goes there and
// comes back to the address it left, signed in, through Firebase's helper pages on this site (public/__/auth/). No
// window. Where to go on to (D-473) rides in this tab's session, since the page that comes back is a new one; the
// promise never settles when it works, the tab is gone.
export async function signInAway(provider: AuthProvider, next?: string) {
  if (!firebase) return
  // Local dev (localhost) can't host the helper pages Firebase comes back through (it builds them only as https), and
  // a trip through another site's loses the result in Chrome: there it stays the window (sign-in.md §8).
  if (import.meta.env.DEV) {
    await signInWithPopup(firebase.auth, provider)
    return
  }
  keepSession(SESSION_KEY.signInAway, JSON.stringify({ next }))
  try {
    await signInWithRedirect(firebase.auth, provider)
  } catch (e) {
    keepSession(SESSION_KEY.signInAway, null)
    throw e
  }
}

// Google sign-in (D-011, D-493): its page in this tab. Throws only what's worth saying.
export async function signInWithGoogle(next?: string) {
  if (!firebase) return
  try {
    // Always Google's account list: without it Google takes the account it used last, so someone who signed in
    // with the wrong one could never pick another, even after signing out.
    const google = new GoogleAuthProvider()
    google.setCustomParameters({ prompt: 'select_account' })
    await signInAway(google, next)
  } catch (e) {
    const code = (e as { code?: string }).code ?? ''
    if (!(code in SIGN_IN_SAYS)) throw e
    const says = SIGN_IN_SAYS[code]
    if (says) throw new Error(says)
  }
}

// Microsoft's page in this tab, as Google's (D-493): personal accounts (Outlook, Hotmail, Live) and work or school
// ones, always its account list.
export async function signInWithMicrosoft(next?: string) {
  if (!firebase) return
  const microsoft = new OAuthProvider('microsoft.com')
  microsoft.setCustomParameters({ prompt: 'select_account' })
  try {
    await signInAway(microsoft, next)
  } catch (e) {
    fail(e, 'Microsoft’s sign-in didn’t work. Try again.')
  }
}

// Back from Google's or Microsoft's page without being signed in (D-493): what went wrong, said on the landing. A
// sign-in that worked Firebase has already finished by the time it says who is here; this reads only a failure.
export async function cameBack() {
  if (!firebase || readSession(SESSION_KEY.signInAway) === null) return
  try {
    if (!(await getRedirectResult(firebase.auth))) keepSession(SESSION_KEY.signInAway, null)
  } catch (e) {
    keepSession(SESSION_KEY.signInAway, null)
    const said = saysOf(e, 'Signing in didn’t work. Try again.')
    if (said) useAuthStore.setState({ error: { message: said.message } })
  }
}

// The address a link was sent to, kept in this browser so the link opened here needs nothing typed; a day at most.
type Kept = { email: string; at: number }
export const keptAddress = (now = Date.now()): string | null => {
  const k = readLocalJson<Kept | null>(KEY.signInEmail, null)
  return k && typeof k.email === 'string' && now - k.at < SIGN_IN_LINK_KEPT_MS ? k.email : null
}

// Sends the link. It comes back to `next` (the page to go on to after signing in: D-473), on this site. The built app
// asks our server (`sendSignInLink`, D-504): Firebase makes the link there and our own mail carries it, from atem-lab.com
// in North Star's words (German to a browser in German). Dev, the emulators and Firebase in memory keep Firebase's own
// mail, which they write down instead of sending (signInDev.ts).
const ownMail = () => import.meta.env.PROD && !useEmulators && !backendChosen()

export async function sendLink(email: string, next = '/') {
  if (!firebase) return
  const address = email.trim()
  const url = `${location.origin}${next}`
  if (ownMail()) {
    // A refusal comes back in the server's own words (an address that looks wrong, too many links just now).
    const lang = navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en'
    try {
      await callFunction('sendSignInLink', { email: address, url, lang, own: true }, 'The link couldn’t be sent. Try again.')
    } catch (e) {
      throw new ServerSaid((e as Error).message)
    }
  } else {
    try {
      await sendSignInLinkToEmail(firebase.auth, address, { url, handleCodeInApp: true })
    } catch (e) {
      fail(e, 'The link couldn’t be sent. Try again.')
    }
  }
  keepLocal(KEY.signInEmail, JSON.stringify({ email: address, at: Date.now() } satisfies Kept))
}

// What our server answered, already in words for the person: said as it is.
export class ServerSaid extends Error {}

// Asked when the link was opened where its address isn't kept (another browser, a phone): Firebase needs it, so a
// link sent to someone else can't be used.
export class NeedsAddress extends Error {
  constructor() {
    super('Which address was the link sent to?')
    this.name = 'NeedsAddress'
  }
}

export class WrongAddress extends Error {
  constructor() {
    super('That’s not the address the link was sent to.')
    this.name = 'WrongAddress'
  }
}

// What a sign-in link adds to the address, taken away once it is used or has failed.
const LINK_PARAMS = ['apiKey', 'oobCode', 'mode', 'lang', 'continueUrl', 'tenantId', 'signin']
export function withoutLink(href: string): string {
  const url = new URL(href)
  for (const p of LINK_PARAMS) url.searchParams.delete(p)
  return url.pathname + url.search + url.hash
}

// Our own code (D-537): the server checks it against the address and answers with a token to sign in with.
async function finishOwn(code: string, address: string, typed: boolean) {
  let token: string
  try {
    ;({ token } = await callFunction<{ token: string }>('useSignInLink', { code, email: address }, 'The link didn’t sign you in. Send a new one.'))
  } catch (e) {
    const why = ((e as Error).cause as { details?: { why?: string } } | undefined)?.details?.why
    // The address kept here is another link's: which was it? One typed wrong is asked again, saying so.
    if (why === 'wrong') throw typed ? new WrongAddress() : new NeedsAddress()
    throw new ServerSaid((e as Error).message)
  }
  await signInWithCustomToken(firebase!.auth, token)
}

// Signs in with the link `href`, by the address given or kept. True: signed in; false: `href` is no sign-in link.
// The address loses the link's parameters as soon as it's read: never left to be copied or shared.
export async function finishLink(href: string, email?: string): Promise<boolean> {
  history.replaceState(history.state, '', withoutLink(location.href))
  const own = ownCode(href)
  if (!firebase || (!own && !isSignInWithEmailLink(firebase.auth, href))) return false
  const address = email?.trim() || keptAddress()
  if (!address) throw new NeedsAddress()
  if (own) await finishOwn(own, address, !!email)
  else {
    try {
      await signInWithEmailLink(firebase.auth, address, href)
    } catch (e) {
      // A typed address the link wasn't sent to: asked again, in those words.
      if ((e as { code?: string }).code === 'auth/invalid-email' && email) throw new WrongAddress()
      fail(e, 'The link didn’t sign you in. Send a new one.')
    }
  }
  keepLocal(KEY.signInEmail, null)
  return true
}

// Settings → account (D-474, sign-in.md §4) ----------------------------------------------------------------------------

const popupOf = (way: 'google' | 'microsoft') => {
  const p = way === 'google' ? new GoogleAuthProvider() : new OAuthProvider('microsoft.com')
  p.setCustomParameters({ prompt: 'select_account' })
  return p
}

// A mail with a link that confirms the address; it comes back to the workspaces page.
export async function confirmAddress() {
  const user = firebase?.auth.currentUser
  if (!user) return
  try {
    await sendEmailVerification(user, { url: `${location.origin}/workspaces` })
  } catch (e) {
    fail(e, 'The mail couldn’t be sent. Try again.')
  }
}

// Reads the account again (a confirmation made in another tab or from the mail), for the account page.
export async function readAgain() {
  await firebase?.auth.currentUser?.reload().catch(noted('reading the account again'))
  refreshUser()
}

// Another way that opens this same account.
export async function addWay(way: 'google' | 'microsoft') {
  const user = firebase?.auth.currentUser
  if (!user) return
  try {
    await linkWithPopup(user, popupOf(way))
  } catch (e) {
    fail(e, 'It couldn’t be added. Try again.')
  }
  refreshUser()
}

// Signing in again by Google's or Microsoft's window, for what takes only a recent sign-in.
export async function againByPopup(way: 'google' | 'microsoft', failed: string) {
  const user = firebase?.auth.currentUser
  if (!user) return
  const p = popupOf(way)
  if (user.email) p.setCustomParameters({ login_hint: user.email })
  try {
    await reauthenticateWithPopup(user, p)
  } catch (e) {
    fail(e, failed)
  }
}

// Signing in again by a link: sent to the account's address; opened in another tab, that tab signs this person in
// afresh, which Firebase passes to this one. Resolves once the sign-in here is newer than the ask; `signal` stops it.
export async function againByLink(signal: AbortSignal) {
  const user = firebase?.auth.currentUser
  if (!firebase || !user?.email) throw new Error('Sign in first.')
  const asked = Date.now()
  await sendLink(user.email, '/workspaces')
  for (;;) {
    if (signal.aborted) throw new Error('Stopped.')
    const now = firebase.auth.currentUser
    const at = now && Date.parse((await now.getIdTokenResult()).authTime)
    if (now?.uid === user.uid && at && at >= asked - 1000) return
    await new Promise((r) => setTimeout(r, SIGN_IN_AGAIN_POLL_MS))
  }
}

// The way to sign in again: Google if it's one of them, else Microsoft, else the link.
export const againWay = (ways: Way[] = []): Way => (ways.includes('google') ? 'google' : ways.includes('microsoft') ? 'microsoft' : ways.includes('email') ? 'email' : 'google')
