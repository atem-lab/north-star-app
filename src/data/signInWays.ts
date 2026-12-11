// The ways in besides Google's (D-474, docs/specs/sign-in.md): Microsoft's popup and a link sent by email. A part
// (`signInCode`, data.parts.ts), so the landing's first load carries only its buttons; asked for ahead when the landing
// is idle, on pointing at a way, and at once at boot when the address holds a sign-in link (auth.ts).
import { OAuthProvider, isSignInWithEmailLink, sendSignInLinkToEmail, signInWithEmailLink, signInWithPopup } from 'firebase/auth'
import { firebase } from './firebase'
import { KEY, readLocalJson, keepLocal } from '../state/local'
import { SIGN_IN_SAYS } from './auth'
import { SIGN_IN_LINK_KEPT_MS } from '../ui/foundation/feel'

// What a failed sign-in by Microsoft or a link says, in plain words (Google's in auth.ts: closing a popup says nothing).
export const LINK_SAYS: Record<string, string> = {
  'auth/invalid-action-code': 'This link has been used or is too old. Send a new one.',
  'auth/expired-action-code': 'This link has been used or is too old. Send a new one.',
  'auth/invalid-email': 'That address doesn’t look right.',
  'auth/missing-email': 'Type the address the link was sent to.',
  'auth/quota-exceeded': 'Too many links were sent just now. Try again later.',
  'auth/too-many-requests': 'Too many tries just now. Try again later.',
  'auth/operation-not-allowed': 'This way in isn’t switched on yet.',
  'auth/account-exists-with-different-credential': 'You’ve signed in with this address another way before (Google, or a link by email). Use that way, then you can add Microsoft in Settings.',
}

// A failure as the person reads it: nothing for a popup they closed, our words for what we know, else `fallback`.
export function saysOf(e: unknown, fallback: string): Error | null {
  const code = (e as { code?: string }).code ?? ''
  if (code in SIGN_IN_SAYS) return SIGN_IN_SAYS[code] ? new Error(SIGN_IN_SAYS[code]!) : null
  if (code in LINK_SAYS) return new Error(LINK_SAYS[code])
  if (e instanceof NeedsAddress) return e
  return new Error(fallback)
}
const fail = (e: unknown, fallback: string) => {
  const said = saysOf(e, fallback)
  if (said) throw said
}

// Microsoft's popup: personal accounts (Outlook, Hotmail, Live) and work or school ones, always its account list.
export async function signInWithMicrosoft() {
  if (!firebase) return
  const microsoft = new OAuthProvider('microsoft.com')
  microsoft.setCustomParameters({ prompt: 'select_account' })
  try {
    await signInWithPopup(firebase.auth, microsoft)
  } catch (e) {
    fail(e, 'Microsoft’s sign-in didn’t work. Try again.')
  }
}

// The address a link was sent to, kept in this browser so the link opened here needs nothing typed; a day at most.
type Kept = { email: string; at: number }
export const keptAddress = (now = Date.now()): string | null => {
  const k = readLocalJson<Kept | null>(KEY.signInEmail, null)
  return k && typeof k.email === 'string' && now - k.at < SIGN_IN_LINK_KEPT_MS ? k.email : null
}

// Sends the link. It comes back to `next` (the page to go on to after signing in: D-473), on this site.
export async function sendLink(email: string, next = '/') {
  if (!firebase) return
  const address = email.trim()
  try {
    await sendSignInLinkToEmail(firebase.auth, address, { url: `${location.origin}${next}`, handleCodeInApp: true })
  } catch (e) {
    fail(e, 'The link couldn’t be sent. Try again.')
  }
  keepLocal(KEY.signInEmail, JSON.stringify({ email: address, at: Date.now() } satisfies Kept))
}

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
const LINK_PARAMS = ['apiKey', 'oobCode', 'mode', 'lang', 'continueUrl', 'tenantId']
export function withoutLink(href: string): string {
  const url = new URL(href)
  for (const p of LINK_PARAMS) url.searchParams.delete(p)
  return url.pathname + url.search + url.hash
}

// Signs in with the link `href`, by the address given or kept. True: signed in; false: `href` is no sign-in link.
// The address loses the link's parameters as soon as it's read: never left to be copied or shared.
export async function finishLink(href: string, email?: string): Promise<boolean> {
  history.replaceState(history.state, '', withoutLink(location.href))
  if (!firebase || !isSignInWithEmailLink(firebase.auth, href)) return false
  const address = email?.trim() || keptAddress()
  if (!address) throw new NeedsAddress()
  try {
    await signInWithEmailLink(firebase.auth, address, href)
  } catch (e) {
    // A typed address the link wasn't sent to: asked again, in those words.
    if ((e as { code?: string }).code === 'auth/invalid-email' && email) throw new WrongAddress()
    fail(e, 'The link didn’t sign you in. Send a new one.')
  }
  keepLocal(KEY.signInEmail, null)
  return true
}
