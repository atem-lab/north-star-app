// The sign-in link's own code, whole (D-537): made, used through the deployed-style function, and what an account made
// beforehand with a password by someone else comes to. On the emulators (npm run test:signin).
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'

process.env.GCLOUD_PROJECT = 'demo-north-star'
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099'
const functionsDir = join(import.meta.dirname, '../functions')
const require = createRequire(join(functionsDir, 'package.json'))
const { initializeApp } = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')
const { getFirestore } = require('firebase-admin/firestore')
initializeApp({ projectId: 'demo-north-star' })
const auth = getAuth()
const db = getFirestore()

// Only types and node's own modules in it, so node reads it as it is.
const { makeCode, takeCode, accountOf, LINK_KEPT_MS, LINK_TRIES, OtherWay } = await import(join(functionsDir, 'src/signInLink.ts'))

const REST = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts'
const post = async (url, body, headers = {}) => {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) })
  return { status: r.status, body: await r.json() }
}
const call = (name, data, from) => post(`http://127.0.0.1:5001/demo-north-star/europe-west1/${name}`, { data }, from ? { 'x-forwarded-for': from } : {})
const claims = (token) => JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString())
const enter = async (email, code) => {
  const got = await call('useSignInLink', { email, code })
  if (got.status !== 200) return got
  return { status: 200, session: (await post(`${REST}:signInWithCustomToken?key=x`, { token: got.body.result.token, returnSecureToken: true })).body }
}
let n = 0
const it = async (what, fn) => {
  await fn()
  n++
  console.log(`ok   ${what}`)
}
const fresh = (who) => `${who}-${Date.now()}@example.com`

await it('someone new comes in, their address confirmed', async () => {
  const email = fresh('new')
  const code = await makeCode(db, email)
  const { status, session } = await enter(email.toUpperCase(), code)
  assert.equal(status, 200)
  const c = claims(session.idToken)
  assert.equal(c.email, email)
  assert.equal(c.email_verified, true)
  assert.equal((await enter(email, code)).status, 400, 'a link works once')
  const again = await enter(email, await makeCode(db, email))
  assert.equal(claims(again.session.idToken).user_id, c.user_id, 'the same person the next time')
})

await it('the code is kept only as a hash, and too old is too old', async () => {
  const email = fresh('old')
  const code = await makeCode(db, email, Date.now() - LINK_KEPT_MS - 1)
  const docs = (await db.collection('signInLinks').get()).docs
  assert.ok(docs.every((d) => !JSON.stringify([d.id, d.data()]).includes(code) && !JSON.stringify(d.data()).includes(email)))
  assert.equal(await takeCode(db, code, email), 'old')
  for (const bad of [null, 5, '', 'ns_x', '../x', `ns_${'a'.repeat(43)}`]) assert.equal(await takeCode(db, bad, email), 'old')
})

await it('a wrong address is asked again a few times, then the link is gone', async () => {
  const email = fresh('mine')
  const code = await makeCode(db, email)
  for (let i = 0; i < LINK_TRIES; i++) assert.equal(await takeCode(db, code, 'other@example.com'), 'wrong')
  assert.equal(await takeCode(db, code, email), 'old')
})

await it('two at the same moment: one gets in', async () => {
  const email = fresh('race')
  const code = await makeCode(db, email)
  const got = await Promise.all([takeCode(db, code, email), takeCode(db, code, email)])
  assert.deepEqual(got.sort(), ['ok', 'old'])
})

await it('an account someone made with a password for that address is not taken over by it', async () => {
  const email = fresh('victim')
  const made = (await post(`${REST}:signUp?key=x`, { email, password: 'theirs-not-yours', returnSecureToken: true })).body
  const { session } = await enter(email, await makeCode(db, email))
  assert.notEqual(claims(session.idToken).user_id, made.localId)
  assert.notEqual((await post(`${REST}:signInWithPassword?key=x`, { email, password: 'theirs-not-yours', returnSecureToken: true })).status, 200, 'the password no longer opens it')
  const old = await post('http://127.0.0.1:9099/securetoken.googleapis.com/v1/token?key=x', { grant_type: 'refresh_token', refresh_token: made.refreshToken })
  assert.notEqual(old.status, 200, 'nor does the session made with it')
})

await it('a confirmed account stays the same one; one of another way, not confirmed, is sent to that way', async () => {
  const email = fresh('kept')
  const u = await auth.createUser({ email, emailVerified: true })
  assert.equal(await accountOf(auth, email), u.uid)
  const other = fresh('ms')
  await auth.importUsers([{ uid: `ms${Date.now()}`, email: other, emailVerified: false, providerData: [{ providerId: 'microsoft.com', uid: 'm1', email: other }] }])
  await assert.rejects(accountOf(auth, other), OtherWay)
  await auth.updateUser(u.uid, { disabled: true })
  await assert.rejects(accountOf(auth, email), OtherWay)
})

await it('someone made in between: the link still ends in one account, and a person’s is never deleted', async () => {
  const email = fresh('between')
  // An account planted; in the moment before it would go, its person signs in with Google (it is confirmed).
  const planted = await auth.createUser({ email, password: 'theirs-not-yours' })
  let looks = 0
  const turning = Object.assign(Object.create(auth), { getUserByEmail: async (e) => (++looks === 2 && (await auth.updateUser(planted.uid, { emailVerified: true })), auth.getUserByEmail(e)), createUser: (u) => auth.createUser(u), deleteUser: (u) => auth.deleteUser(u) })
  assert.equal(await accountOf(turning, email), planted.uid)
  // Nobody there, then someone, just before it is made.
  const late = fresh('late')
  let made
  const raced = Object.assign(Object.create(auth), { getUserByEmail: (e) => auth.getUserByEmail(e), deleteUser: (u) => auth.deleteUser(u), createUser: async (u) => (made ??= await auth.createUser({ email: late, emailVerified: true }), auth.createUser(u)) })
  assert.equal(await accountOf(raced, late), made.uid)
})

await it('one network of many IPv6 lines is held too', async () => {
  const net = `2001:db8:${Math.floor(Math.random() * 60000).toString(16)}`
  const bad = { email: 'x@example.com', code: `ns_${'c'.repeat(43)}` }
  // One at a time: they all write the same count. 45 from each of four lines (60 allowed) fill the network's 180.
  const got = []
  for (let i = 0; i < 181; i++) got.push((await call('useSignInLink', bad, `${net}:${(i % 4) + 1}::1`)).status)
  assert.deepEqual([got.filter((s) => s === 400).length, got[180]], [180, 429])
})

await it('one caller may try only so often, another still can', async () => {
  const net = `198.51.${Math.floor(Math.random() * 250)}`
  const bad = { email: 'x@example.com', code: `ns_${'b'.repeat(43)}` }
  const got = []
  for (let i = 0; i < 61; i++) got.push((await call('useSignInLink', bad, `${net}.1`)).status)
  assert.deepEqual([got.filter((s) => s === 400).length, got[60]], [60, 429])
  assert.equal((await call('useSignInLink', bad, `${net}.2`)).status, 400)
})

console.log(`\n${n} passed`)
