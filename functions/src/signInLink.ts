// The sign-in link's own code (D-537, docs/specs/sign-in.md §9): made here, kept only as its hash with the hash of the
// address it was sent to, used once within the hour. Firebase's email link needs its password sign-in switched on, which
// the app never offers; with our own code that can stay off. index.ts asks, counts, mails and answers.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import type { Auth, UserRecord } from 'firebase-admin/auth'
import type { Firestore } from 'firebase-admin/firestore'

// Ours starts with this, so the app tells it from a code of Firebase's (links mailed before D-537).
const OWN_CODE = 'ns_'
export const LINK_KEPT_MS = 60 * 60 * 1000
// Wrong addresses typed for one link before it is thrown away.
export const LINK_TRIES = 5
const CODE = /^ns_[A-Za-z0-9_-]{43}$/

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex')
const addressHash = (email: string) => sha256(email.trim().toLowerCase())
const refOf = (db: Firestore, code: string) => db.doc(`signInLinks/${sha256(code)}`)
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

export async function makeCode(db: Firestore, email: string, now = Date.now()): Promise<string> {
  const code = OWN_CODE + randomBytes(32).toString('base64url')
  await refOf(db, code).create({ address: addressHash(email), at: now, tries: 0 })
  return code
}

// Uses the code up. `old`: used, too old or never made; `wrong`: not the address it was sent to (the link stays, for the
// right one, a few times).
export async function takeCode(db: Firestore, code: unknown, email: string, now = Date.now()): Promise<'ok' | 'old' | 'wrong'> {
  if (typeof code !== 'string' || !CODE.test(code)) return 'old'
  const ref = refOf(db, code)
  return db.runTransaction(async (tx) => {
    const d = (await tx.get(ref)).data() as { address: string; at: number; tries: number } | undefined
    if (!d) return 'old'
    if (now - d.at > LINK_KEPT_MS) return (tx.delete(ref), 'old')
    if (same(d.address, addressHash(email))) return (tx.delete(ref), 'ok')
    if (d.tries + 1 >= LINK_TRIES) tx.delete(ref)
    else tx.update(ref, { tries: d.tries + 1 })
    return 'wrong'
  })
}

export class OtherWay extends Error {}

const found = (auth: Auth, email: string): Promise<UserRecord | null> =>
  auth.getUserByEmail(email).catch((e: { code?: string }) => {
    if (e.code === 'auth/user-not-found') return null
    throw e
  })

// The account of whoever holds this address, which opening the link has just proved. One nobody ever proved is not
// theirs: made with a password (the app has none), it goes; made by another way in, that way stays the one to use.
export async function accountOf(auth: Auth, email: string, again = true): Promise<string> {
  const was = await found(auth, email)
  if (was?.disabled) throw new OtherWay('This account is switched off.')
  if (was?.emailVerified) return was.uid
  if (was) {
    if (was.providerData.some((p) => p.providerId !== 'password')) throw new OtherWay('You’ve signed in with this address another way before. Use that way.')
    // Looked at once more right before: signed in another way this very moment, it is a person's now.
    if ((await found(auth, email))?.emailVerified) return accountOf(auth, email, false)
    await auth.deleteUser(was.uid)
  }
  try {
    return (await auth.createUser({ email, emailVerified: true })).uid
  } catch (e) {
    // Made by someone else in between: looked at again, once, so the link used isn't lost.
    if (again && (e as { code?: string }).code === 'auth/email-already-exists') return accountOf(auth, email, false)
    throw e
  }
}
