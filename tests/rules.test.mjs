// Security-rule tests (Q-011) against the local emulators.
// Run: npm run test:rules
import assert from 'node:assert/strict'
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, GoogleAuthProvider, OAuthProvider, signInWithCredential } from 'firebase/auth'
import { connectDatabaseEmulator, get as rtGet, getDatabase, ref, remove as rtRemove, runTransaction as rtTransaction, serverTimestamp, set as rtSet, update as rtUpdate } from 'firebase/database'
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { connectStorageEmulator, deleteObject, getBytes, getStorage, ref as fileRef, uploadBytes } from 'firebase/storage'
import { readFileSync } from 'node:fs'

const PROJECT = 'demo-north-star'
const config = { apiKey: 'demo-key', projectId: PROJECT, databaseURL: `http://127.0.0.1:9010?ns=${PROJECT}-default-rtdb`, storageBucket: `${PROJECT}.appspot.com` }

// `verified: false`: an address the provider didn't confirm (Microsoft may leave it so, D-474).
async function client(name, { verified = true } = {}) {
  const app = initializeApp(config, name)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const fs = getFirestore(app)
  connectFirestoreEmulator(fs, '127.0.0.1', 8080)
  const rt = getDatabase(app)
  connectDatabaseEmulator(rt, '127.0.0.1', 9010)
  const st = getStorage(app)
  connectStorageEmulator(st, '127.0.0.1', 9199)
  let uid = null
  if (name !== 'anon') {
    const token = JSON.stringify({ sub: `test-${name}`, email: `${name}@example.com`, email_verified: verified })
    // Google's addresses are always confirmed; Microsoft's stand in for one that isn't.
    const credential = verified ? GoogleAuthProvider.credential(token) : new OAuthProvider('microsoft.com').credential({ idToken: token })
    uid = (await signInWithCredential(auth, credential)).user.uid
  }
  return { fs, rt, st, uid, name }
}

// Writes a doc as the emulator's owner, past the rules: for what no client may write.
const enc = (v) =>
  v === null ? { nullValue: null }
    : typeof v === 'string' ? { stringValue: v }
    : typeof v === 'boolean' ? { booleanValue: v }
      : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
        : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } }
          : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } }
async function seed(path, data) {
  const r = await fetch(`http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: enc(data).mapValue.fields }),
  })
  if (!r.ok) throw new Error(await r.text())
}

// Writes RTDB as the emulator's owner, past the rules: the copy of roles and documents that functions keep (D-426).
async function rtSeed(path, data) {
  const r = await fetch(`http://127.0.0.1:9010/${path}.json?ns=${PROJECT}-default-rtdb`, {
    method: 'PUT',
    headers: { Authorization: 'Bearer owner' },
    body: JSON.stringify(data),
  })
  if (!r.ok) throw new Error(await r.text())
}

let passed = 0
let failed = 0
async function check(label, expectAllowed, fn) {
  let allowed = true
  let err
  try {
    await fn()
  } catch (e) {
    allowed = false
    err = e
  }
  const ok = allowed === expectAllowed
  ok ? passed++ : failed++
  console.log(`${ok ? '✔' : '✘'} ${expectAllowed ? 'allow' : 'deny '}  ${label}${ok || !err ? '' : `  (${err.code ?? err.message})`}`)
}
const allow = (l, f) => check(l, true, f)
const deny = (l, f) => check(l, false, f)

const alice = await client('alice')
const bob = await client('bob')
const carol = await client('carol')
const dave = await client('dave')
// Never a member of anything.
const erin = await client('erin')
const anon = await client('anon')

// Alice creates a workspace + invite code in one batch, like createWorkspace().
const wsRef = doc(collection(alice.fs, 'workspaces'))
const wid = wsRef.id
let CODE = 'TESTCODE'
const acme = { name: 'Acme', ownerId: alice.uid, memberIds: [alice.uid], roles: { [alice.uid]: 'owner' }, inviteCode: CODE, createdAt: Date.now() }
// Born without `cardsIn`: the rules no longer ask it (card-types.md step 2.8, every card is in `cards`).
await allow('owner creates workspace + invite code', async () => {
  const b = writeBatch(alice.fs)
  b.set(wsRef, acme)
  b.set(doc(alice.fs, 'inviteCodes', CODE), { workspaceId: wid, createdBy: alice.uid })
  await b.commit()
})
await deny('create workspace owned by someone else', () =>
  addDoc(collection(bob.fs, 'workspaces'), { name: 'x', ownerId: alice.uid, memberIds: [alice.uid], roles: { [alice.uid]: 'owner' }, inviteCode: 'X', createdAt: 1 }),
)
await deny('create workspace without a name', () =>
  addDoc(collection(bob.fs, 'workspaces'), { ownerId: bob.uid, memberIds: [bob.uid], roles: { [bob.uid]: 'owner' }, inviteCode: 'X', createdAt: 1 }),
)
await deny('create workspace with a name too long', () =>
  addDoc(collection(bob.fs, 'workspaces'), { name: 'x'.repeat(201), ownerId: bob.uid, memberIds: [bob.uid], roles: { [bob.uid]: 'owner' }, inviteCode: 'X', createdAt: 1 }),
)
await deny('create workspace granting yourself extra roles', () =>
  addDoc(collection(bob.fs, 'workspaces'), { name: 'x', ownerId: bob.uid, memberIds: [bob.uid], roles: { [bob.uid]: 'owner', [carol.uid]: 'owner' }, inviteCode: 'X', createdAt: 1 }),
)
await deny('invite code for a workspace you do not own', () =>
  writeBatch(bob.fs).set(doc(bob.fs, 'inviteCodes', 'BOBCODE1'), { workspaceId: wid, createdBy: bob.uid }).commit(),
)

// Every card is in `cards` (D-499, card-types.md step 2.8), its type in `type`.
const cards = (fs) => collection(fs, 'workspaces', wid, 'cards')
await allow('owner reads workspace', () => getDoc(doc(alice.fs, 'workspaces', wid)))
await allow('owner creates idea', () => addDoc(cards(alice.fs), { type: 'idea', title: 'First', pieceId: 'p1', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))

await deny('non-member reads workspace', () => getDoc(doc(bob.fs, 'workspaces', wid)))
await deny('non-member lists the cards', () => getDocs(cards(bob.fs)))
await deny('non-member creates idea', () => addDoc(cards(bob.fs), { type: 'idea', title: 'x', pieceId: 'p1', x: 0, y: 0 }))
await deny('signed-out user reads invite code', () => getDoc(doc(anon.fs, 'inviteCodes', CODE)))
await allow('signed-in user gets invite code by exact value', () => getDoc(doc(bob.fs, 'inviteCodes', CODE)))
await deny('anyone lists invite codes', () => getDocs(collection(bob.fs, 'inviteCodes')))

const join = (who, fields) => updateDoc(doc(who.fs, 'workspaces', wid), fields)
// D-062: a code no longer joins by itself.
await deny('join directly without a code', () => join(bob, { memberIds: arrayUnion(bob.uid), [`roles.${bob.uid}`]: 'editor' }))

// Join requests (D-062): a code sends a request; the owner approves or denies.
const reqRef = (fs, uid) => doc(fs, 'joinRequests', `${wid}_${uid}`)
const request = (who, extra = {}) => ({ workspaceId: wid, uid: who.uid, name: who.name, email: `${who.name}@example.com`, code: CODE, createdAt: 1, ...extra })
bob.name = 'bob'
carol.name = 'carol'
await deny('request with a wrong code', () => setDoc(reqRef(bob.fs, bob.uid), request(bob, { code: 'WRONG' })))
await deny('request on behalf of someone else', () => setDoc(reqRef(bob.fs, carol.uid), request(carol)))
await deny('request carrying an owner (dropped, D-248)', () => setDoc(reqRef(bob.fs, bob.uid), request(bob, { ownerId: alice.uid })))
await deny('request with someone else\'s email', () => setDoc(reqRef(bob.fs, bob.uid), request(bob, { email: 'alice@example.com' })))
await deny('request with extra fields', () => setDoc(reqRef(bob.fs, bob.uid), request(bob, { role: 'owner' })))
await deny('owner requests to join their own workspace', () => setDoc(reqRef(alice.fs, alice.uid), { ...request(bob), uid: alice.uid, email: 'alice@example.com' }))
// An address not confirmed (D-474): the request goes without it, never with it.
{
  const una = await client('una', { verified: false })
  una.name = 'una'
  await deny('request carrying an unconfirmed address', () => setDoc(reqRef(una.fs, una.uid), request(una)))
  await allow('request without an unconfirmed address', () => setDoc(reqRef(una.fs, una.uid), (({ email: _e, ...r }) => r)(request(una))))
  await allow('requester withdraws it', () => deleteDoc(reqRef(una.fs, una.uid)))
}
await deny('request without a confirmed address', () => setDoc(reqRef(bob.fs, bob.uid), (({ email: _e, ...r }) => r)(request(bob))))
await allow('request with the right code', () => setDoc(reqRef(bob.fs, bob.uid), request(bob)))
await deny('request again over a pending one', () => setDoc(reqRef(bob.fs, bob.uid), request(bob, { createdAt: 2 })))
await allow('requester reads their request', () => getDoc(reqRef(bob.fs, bob.uid)))
await allow('requester lists their own requests', () => getDocs(query(collection(bob.fs, 'joinRequests'), where('uid', '==', bob.uid))))
await deny('someone else reads the request', () => getDoc(reqRef(carol.fs, bob.uid)))
await deny('anyone lists all requests', () => getDocs(collection(carol.fs, 'joinRequests')))
await allow('owner lists the workspace\'s requests', () =>
  getDocs(query(collection(alice.fs, 'joinRequests'), where('workspaceId', '==', wid))),
)
await deny('pending requester still cannot read the workspace', () => getDoc(doc(bob.fs, 'workspaces', wid)))
await deny('requester approves themselves', () => join(bob, { memberIds: arrayUnion(bob.uid), [`roles.${bob.uid}`]: 'editor' }))
await allow('owner approves: adds the member and deletes the request', () => {
  const b = writeBatch(alice.fs)
  b.update(doc(alice.fs, 'workspaces', wid), { memberIds: arrayUnion(bob.uid), [`roles.${bob.uid}`]: 'editor' })
  b.delete(reqRef(alice.fs, bob.uid))
  return b.commit()
})
await deny('member requests to join again', () => setDoc(reqRef(bob.fs, bob.uid), request(bob)))
await allow('carol requests', () => setDoc(reqRef(carol.fs, carol.uid), request(carol)))
await deny('a member (not owner) deletes someone\'s request', () => writeBatch(bob.fs).delete(reqRef(bob.fs, carol.uid)).commit())
await allow('owner denies the request', () => writeBatch(alice.fs).delete(reqRef(alice.fs, carol.uid)).commit())
await allow('carol requests again', () => setDoc(reqRef(carol.fs, carol.uid), request(carol)))
await allow('requester withdraws their request', () => writeBatch(carol.fs).delete(reqRef(carol.fs, carol.uid)).commit())

// Email invites (D-062): an invite (`invites/<wid>_<email>`) is the one record of an invited address (D-323, D13).
await deny('uninvited user reads the workspace', () => getDoc(doc(dave.fs, 'workspaces', wid)))
const inviteRef = (fs, email) => doc(fs, 'invites', `${wid}_${email}`)
const inviteOf = (email, extra = {}) => ({ workspaceId: wid, email, name: 'Acme', memberCount: 2, invitedBy: alice.uid, at: 1, ...extra })
const invite = (who, email, extra) => setDoc(inviteRef(who.fs, email), inviteOf(email, { invitedBy: who.uid, ...extra }))
await deny('member (not owner) writes an invite', () => invite(bob, 'dave@example.com'))
await deny('an invite in someone else\'s name', () => invite(alice, 'dave@example.com', { invitedBy: bob.uid }))
await deny('an invite carrying more than its name and count', () => invite(alice, 'dave@example.com', { inviteCode: CODE }))
await deny('an invite under another id', () => setDoc(doc(alice.fs, 'invites', 'x'), inviteOf('dave@example.com')))
await deny('invited addresses written on the workspace doc (D13)', () => join(alice, { invitedEmails: ['dave@example.com'] }))
await allow('owner invites an email', () => invite(alice, 'dave@example.com'))
await allow('owner invites a second email', () => invite(alice, 'carol@example.com'))
await deny('invitee reads the workspace doc (D-323)', () => getDoc(doc(dave.fs, 'workspaces', wid)))
await allow('invitee reads their invite', async () => {
  const d = (await getDoc(inviteRef(dave.fs, 'dave@example.com'))).data()
  assert.deepEqual(Object.keys(d).sort(), ['at', 'email', 'invitedBy', 'memberCount', 'name', 'workspaceId'])
})
await allow('invitee lists their invites', () => getDocs(query(collection(dave.fs, 'invites'), where('email', '==', 'dave@example.com'))))
await deny("invitee reads someone else's invite", () => getDoc(inviteRef(dave.fs, 'carol@example.com')))
await deny('anyone lists every invite', () => getDocs(collection(dave.fs, 'invites')))
await allow("the owner lists the workspace's invites", () => getDocs(query(collection(alice.fs, 'invites'), where('workspaceId', '==', wid))))
await deny("a member (not owner) lists the workspace's invites (D13: the addresses)", () => getDocs(query(collection(bob.fs, 'invites'), where('workspaceId', '==', wid))))
await deny("a member (not owner) reads an invite (D13)", () => getDoc(inviteRef(bob.fs, 'carol@example.com')))
await deny('a browser keeps the name current (the server does, D12)', () => updateDoc(inviteRef(alice.fs, 'carol@example.com'), { name: 'Acme Inc' }))
await deny('invitee renames their invite', () => updateDoc(inviteRef(dave.fs, 'dave@example.com'), { name: 'Mine now' }))
await deny('invitee lists the cards before joining', () => getDocs(cards(dave.fs)))
const joinBy = (who, role, drop = true) => {
  const b = writeBatch(who.fs).update(doc(who.fs, 'workspaces', wid), { memberIds: arrayUnion(who.uid), [`roles.${who.uid}`]: role })
  if (drop) b.delete(inviteRef(who.fs, `${who.name}@example.com`))
  return b.commit()
}
await deny('invitee joins as owner', () => joinBy(dave, 'owner'))
await deny('invitee joins but keeps the invite', () => joinBy(dave, 'editor', false))
await deny('outsider joins on someone else\'s invite', async () => {
  const outsider = await client('erin')
  await writeBatch(outsider.fs)
    .update(doc(outsider.fs, 'workspaces', wid), { memberIds: arrayUnion(outsider.uid), [`roles.${outsider.uid}`]: 'editor' })
    .delete(inviteRef(outsider.fs, 'dave@example.com'))
    .commit()
})
await allow('invitee joins, their invite gone with it', () => joinBy(dave, 'editor'))
await allow('new member lists the cards', () => getDocs(cards(dave.fs)))
await allow('invitee declines: their invite deleted', () => deleteDoc(inviteRef(carol.fs, 'carol@example.com')))
await allow('owner takes an invite back', async () => {
  await invite(alice, 'grace@example.com')
  await deleteDoc(inviteRef(alice.fs, 'grace@example.com'))
})
// The workspace's name (audit P2): text, 1–200 characters.
await deny('a workspace named with a number', () => join(bob, { name: 42 }))
await deny('a workspace with too long a name', () => join(bob, { name: 'x'.repeat(201) }))
await deny('an owner empties the name', () => join(alice, { name: '' }))
await allow('an editor renames it', () => join(bob, { name: 'Acme' }))
await deny('declined invitee reads the workspace', () => getDoc(doc(carol.fs, 'workspaces', wid)))

// New code (D-062): the old one stops working.
const OLD_CODE = CODE
CODE = 'NEWCODE2'
await deny('member (not owner) changes the code', () => join(bob, { inviteCode: CODE }))
await allow('owner swaps in a new code', () => {
  const b = writeBatch(alice.fs)
  b.delete(doc(alice.fs, 'inviteCodes', OLD_CODE))
  b.set(doc(alice.fs, 'inviteCodes', CODE), { workspaceId: wid, createdBy: alice.uid })
  b.update(doc(alice.fs, 'workspaces', wid), { inviteCode: CODE })
  return b.commit()
})
await deny('request with the old code', () => setDoc(reqRef(carol.fs, carol.uid), request(carol, { code: OLD_CODE })))
await allow('request with the new code', () => setDoc(reqRef(carol.fs, carol.uid), request(carol)))

await allow('member reads workspace', () => getDoc(doc(bob.fs, 'workspaces', wid)))
await allow('member lists the cards', () => getDocs(cards(bob.fs)))
await allow('member creates idea', () => addDoc(cards(bob.fs), { type: 'idea', title: 'Bob', pieceId: 'p1', x: 1, y: 1, createdAt: 1, updatedAt: 1 }))
await allow('member renames workspace', () => join(bob, { name: 'Acme 2' }))
await allow('member describes workspace', () => join(bob, { description: 'Shift scheduling for small restaurants' }))
await deny('workspace description too long', () => join(bob, { description: 'x'.repeat(1001) }))
await deny('workspace description not text', () => join(bob, { description: 5 }))
await allow('member says what the workspace is for (D-530)', () => join(bob, { uses: ['idea', 'sell'] }))
await allow('none of the use cases', () => join(bob, { uses: [] }))
await deny('a use case not in the list', () => join(bob, { uses: ['idea', 'cook'] }))
await deny('use cases not a list', () => join(bob, { uses: 'idea' }))
await deny('more use cases than there are', () => join(bob, { uses: ['idea', 'build', 'learn', 'sell', 'idea'] }))
await allow('member says what money is counted in (D-536)', () => join(bob, { currency: 'USD' }))
await deny('a currency not in the list', () => join(bob, { currency: 'BTC' }))

// Content shapes (D-036 to D-038).
const sub = (fs, name) => collection(fs, 'workspaces', wid, name)
const card = { title: 'Card', pieceId: 'p1', x: 0, y: 0, createdAt: 1, updatedAt: 1 }
await deny('unknown collection', () => addDoc(sub(bob.fs, 'secrets'), { title: 'x' }))
const idea = { ...card, type: 'idea' }
const feature = { ...card, type: 'feature' }
await deny('a card on no plane (1.0, D-248)', () => addDoc(cards(bob.fs), { type: 'idea', title: 'x', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await deny('idea without a position', () => addDoc(cards(bob.fs), { type: 'idea', title: 'x', createdAt: 1, updatedAt: 1 }))
await deny('idea with a numeric title', () => addDoc(cards(bob.fs), { ...idea, title: 5 }))
await deny('a card with no type', () => addDoc(cards(bob.fs), card))
await allow('feature with priority, status, effort', () => addDoc(cards(bob.fs), { ...feature, values: { priority: 'P1', status: 'planned', effort: 'M' } }))
await allow('feature with an impact', () => addDoc(cards(bob.fs), { ...feature, values: { impact: 'high' } }))
// D-538 phase 4 step 5: Test an idea's six are kept as any type's, their values the app's to check (model/clean.ts).
await allow("feature's values checked by the app, as any type's", () => addDoc(cards(bob.fs), { ...feature, values: { impact: 'huge' } }))
await deny('a card with more values than a type has fields', () => addDoc(cards(bob.fs), { ...feature, values: Object.fromEntries(Array.from({ length: 25 }, (_, i) => [`k${i}`, 1])) }))
await deny("feature with its priority beside its values, as its old collection kept it", () => addDoc(cards(bob.fs), { ...feature, priority: 'P1' }))
// Parts folded into a feature (D-164): on All the feature's, on a plane the placement's.
await allow('feature with its parts folded', () => addDoc(cards(bob.fs), { ...feature, folded: true }))
await deny('feature folded with a non-bool', () => addDoc(cards(bob.fs), { ...feature, folded: 'yes' }))
// Packages (D-239); one with its members, and one without, are in step 2.2's cases below.
await deny('a package with members that are not a list', () => addDoc(cards(bob.fs), { ...card, type: 'package', memberIds: 'a' }))
// A holder's frame as drawn or resized (D-531): a package's size, never on a card that holds nothing, never 0.
await allow('a package drawn empty, its frame its own size', () => addDoc(cards(bob.fs), { ...card, type: 'package', memberIds: [], w: 300, h: 200 }))
await deny('a package frame of no size', () => addDoc(cards(bob.fs), { ...card, type: 'package', memberIds: [], w: 0, h: 200 }))
await deny('a package frame with a size that is no number', () => addDoc(cards(bob.fs), { ...card, type: 'package', memberIds: [], w: '300', h: 200 }))
// Whether its type holds cards is the app's to read, for the six as for a workspace's own (D-538 phase 4 step 5).
await allow('a customer with a frame', () => addDoc(cards(bob.fs), { ...card, type: 'customer', w: 300, h: 200 }))
// When a card last moved to another stage (D-536): a number.
await allow('a feature that moved to building, and when', () => addDoc(cards(bob.fs), { ...feature, values: { status: 'building' }, stageAt: 5 }))
await deny('a card whose stage time is no number', () => addDoc(cards(bob.fs), { ...feature, stageAt: 'today' }))
await deny('the old board\'s planes (D-248)', () => addDoc(sub(bob.fs, 'planes'), { name: 'Competitors', order: 1, createdAt: 1 }))
await deny('the old board\'s placements (D-248)', () => setDoc(doc(sub(bob.fs, 'placements'), 'p1_c1'), { planeId: 'p1', itemId: 'c1', itemType: 'idea', x: 1, y: 2 }))
// The canvas (D-176): planes placed on it (D-180).
const piece = { kind: 'plane', x: -480, y: -300, w: 960, h: 600, createdAt: 1, updatedAt: 1 }
await allow('a plane on the canvas', () => addDoc(sub(bob.fs, 'pieces'), piece))
await allow('a named plane on the canvas', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, name: 'Pricing' }))
await deny('a piece called a board (before D-180, D-248)', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'board' }))
await deny('a canvas piece of an unknown kind', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'video' }))
await deny('a canvas piece without a size', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, w: 0 }))
await deny('a canvas piece without a place', () => addDoc(sub(bob.fs, 'pieces'), { kind: 'plane', w: 1, h: 1, createdAt: 1, updatedAt: 1 }))
const axis = (type) => ({ ...(type ? { type } : {}), items: [] })
const setup = { rows: axis('feature'), cols: { items: [{ id: 'a1', name: 'price' }] }, cell: 'scale', steps: [{ id: 'no', glyph: '✕', label: 'no', tone: 'dim' }], reading: true }
await allow('a matrix on the canvas (D-204)', () => setDoc(doc(sub(bob.fs, 'pieces'), 'm1'), { ...piece, kind: 'matrix', matrix: setup }))
await deny('a plane with a matrix setup', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, matrix: setup }))
await deny('a matrix with an unknown cell kind', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'matrix', matrix: { ...setup, cell: 'colour' } }))
await allow('a matrix with totals at both ends as a line, cells as marks (D-212)', () =>
  setDoc(doc(sub(bob.fs, 'pieces'), 'm2'), { ...piece, kind: 'matrix', matrix: { ...setup, totalsAt: 'both', totalsAs: 'bar', marks: true } }))
await deny('a matrix with totals somewhere unknown', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'matrix', matrix: { ...setup, totalsAt: 'side' } }))
await deny('a matrix with totals as a pie', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'matrix', matrix: { ...setup, totalsAs: 'pie' } }))
await deny('a matrix axis of an unknown type', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'matrix', matrix: { ...setup, rows: axis('video') } }))
await allow('a matrix of every card of a made type, its list unfolded (D-499 phase 8)', () =>
  addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'matrix', matrix: { ...setup, rows: { ...axis('ct-deal'), unfold: 'list', open: ['f1'] } } }))
await deny('a matrix axis of a made type by a wrong id', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'matrix', matrix: { ...setup, rows: axis('ct-Deal!') } }))
await allow('a matrix cell', () => setDoc(doc(sub(bob.fs, 'cells'), 'm1_f1_a1'), { matrixId: 'm1', row: 'f1', col: 'a1', value: 'no', updatedAt: 1 }))
await allow('a matrix whose features unfold into what they are judged on, one shown open (D-249)', () =>
  setDoc(doc(sub(bob.fs, 'pieces'), 'm3'), { ...piece, kind: 'matrix', matrix: { ...setup, rows: { ...axis('feature'), unfold: 'criteria', open: ['f1'] } } }))
await deny('a matrix axis unfolding into something unknown', () =>
  addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'matrix', matrix: { ...setup, rows: { ...axis('feature'), unfold: 'parts-of-parts' } } }))
await allow('a cell on what a feature unfolded into (D-249)', () => setDoc(doc(sub(bob.fs, 'cells'), 'm3_f1~c0_a1'), { matrixId: 'm3', row: 'f1~c0', col: 'a1', value: 'full', updatedAt: 1 }))
await allow('a matrix cell with a number, a note, not relevant and a confidence', () =>
  setDoc(doc(sub(bob.fs, 'cells'), 'm1_f2_a1'), { matrixId: 'm1', row: 'f2', col: 'a1', value: 4.5, notes: 'seen on their site', notRelevant: true, confidence: 'guess', updatedAt: 1 }))
await deny('a matrix cell under another id', () => setDoc(doc(sub(bob.fs, 'cells'), 'm1_f1'), { matrixId: 'm1', row: 'f1', col: 'a1', updatedAt: 1 }))
await deny('a matrix cell with a list for a value', () => setDoc(doc(sub(bob.fs, 'cells'), 'm1_f3_a1'), { matrixId: 'm1', row: 'f3', col: 'a1', value: ['x'], updatedAt: 1 }))
const table = { rows: { rules: [{ field: 'type', values: ['feature'] }], items: [] }, cols: [{ id: 'c1', field: 'status' }, { id: 'c2', name: 'cost', kind: 'number' }], sort: { col: 'c2' } }
await allow('a table on the canvas (D-209)', () => setDoc(doc(sub(bob.fs, 'pieces'), 't1'), { ...piece, kind: 'table', table }))
await deny('a plane with a table setup', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, table }))
await deny('a table without its rows', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'table', table: { cols: [] } }))
await deny('a table with rules that are not a list', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'table', table: { ...table, rows: { rules: 'all', items: [] } } }))
await allow('a table stuck to a plane (D-210)', () => setDoc(doc(sub(bob.fs, 'pieces'), 't2'), { ...piece, kind: 'table', table, stuckTo: 'p1' }))
await deny('a plane stuck to a plane', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, stuckTo: 'p1' }))
// Opened onto the canvas (D-228).
await allow('a table opened onto the canvas', () => setDoc(doc(sub(bob.fs, 'pieces'), 't3'), { ...piece, kind: 'table', table, open: true }))
await deny('a plane opened onto the canvas', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, open: true }))
await deny('a table opened with a string', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'table', table, open: 'yes' }))
await allow('a table cell', () => setDoc(doc(sub(bob.fs, 'cells'), 't1_f1_c2'), { matrixId: 't1', row: 'f1', col: 'c2', value: 1200, updatedAt: 1 }))
// A kanban (D-251): its columns on the piece, its tasks in `tasks`.
const kanban = { cols: [{ id: 'k1', name: 'todo' }, { id: 'k2', name: 'doing' }, { id: 'k3', name: 'done', done: true }] }
await allow('a kanban on the canvas (D-251)', () => setDoc(doc(sub(bob.fs, 'pieces'), 'kb1'), { ...piece, kind: 'kanban', kanban }))
await allow('a kanban opened onto the canvas', () => setDoc(doc(sub(bob.fs, 'pieces'), 'kb2'), { ...piece, kind: 'kanban', kanban, open: true }))
await deny('a plane with kanban columns', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kanban }))
await deny('a kanban without columns', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { cols: [] } }))
await deny('a kanban with something else in its setup', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { ...kanban, swimlanes: [] } }))
await allow('a kanban stuck to a plane (D-255)', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban, stuckTo: 'p1' }))
await deny('a kanban with the old every-plane switch (D-303)', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { ...kanban, everyPlane: true }, stuckTo: 'p1' }))
await allow('a timeline on the canvas (D-262)', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'timeline' }))
await allow('a timeline with rows by who, stuck to a kanban', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'timeline', timeline: { rows: 'assignee' }, stuckTo: 'kb1' }))
await deny('a timeline with the old hand-picked kanbans', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'timeline', timeline: { kanbans: ['kb1'] } }))
await allow('a timeline opened onto the canvas (D-289)', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'timeline', open: true }))
await deny('a timeline with rows by something unknown', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'timeline', timeline: { rows: 'weather' } }))
await deny('a plane with a timeline setup', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, timeline: {} }))
await allow('a kanban in lanes by who (D-258)', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { ...kanban, rows: 'assignee' } }))
await deny('a kanban in lanes by something unknown', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { ...kanban, rows: 'mood' } }))
await deny('a documents list stuck to a plane', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'documents', stuckTo: 'p1' }))
const task = { pieceId: 'kb1', col: 'k1', order: 1, title: 'Call three bakeries', uid: bob.uid, createdAt: 1, updatedAt: 1 }
await allow('a task', () => addDoc(sub(bob.fs, 'tasks'), task))
await allow('a task given to someone, due, for a card, with a checklist', () =>
  addDoc(sub(bob.fs, 'tasks'), { ...task, assignee: alice.uid, assigneeName: 'Alice', due: '2026-11-02', cardId: 'f1', cardType: 'feature', checks: [{ id: 'c1', text: 'list them' }, { id: 'c2', text: 'call', done: true }], notes: 'mornings' }))
await deny('a task with a title too long', () => addDoc(sub(bob.fs, 'tasks'), { ...task, title: 'x'.repeat(201) }))
await deny('a task without an order', () => addDoc(sub(bob.fs, 'tasks'), { ...task, order: 'first' }))
await deny('a task due on a day not written as a day', () => addDoc(sub(bob.fs, 'tasks'), { ...task, due: 'next week' }))
// A first day (D-304).
await allow('a task from a first day to its due day', () => addDoc(sub(bob.fs, 'tasks'), { ...task, start: '2026-10-28', due: '2026-11-02' }))
await deny('a task starting on a day not written as a day', () => addDoc(sub(bob.fs, 'tasks'), { ...task, start: 'monday' }))
await deny('a task for an unknown kind of card', () => addDoc(sub(bob.fs, 'tasks'), { ...task, cardId: 'x', cardType: 'video' }))
await deny('a task with a field nobody knows', () => addDoc(sub(bob.fs, 'tasks'), { ...task, points: 3 }))
await allow('a finished task with what it taught logged (D-254)', () => addDoc(sub(bob.fs, 'tasks'), { ...task, cardId: 'p1', cardType: 'problem', learned: 'ev1' }))
await deny('a task whose learned is not text', () => addDoc(sub(bob.fs, 'tasks'), { ...task, learned: true }))
await allow('a task with labels and a priority (D-256)', () => addDoc(sub(bob.fs, 'tasks'), { ...task, labels: ['research', 'ops'], priority: 'P1' }))
await allow('a task given by someone, when (D-261)', () => addDoc(sub(bob.fs, 'tasks'), { ...task, assignee: alice.uid, assigneeName: 'Alice', givenAt: 7, givenBy: bob.uid }))
await deny('a task given at a time that is not a number', () => addDoc(sub(bob.fs, 'tasks'), { ...task, givenAt: 'now' }))
await deny('a task with an unknown priority', () => addDoc(sub(bob.fs, 'tasks'), { ...task, priority: 'urgent' }))
await deny('a task with labels that are not a list', () => addDoc(sub(bob.fs, 'tasks'), { ...task, labels: 'research' }))
await allow('a kanban holding features by status (D-268)', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { ...kanban, holds: 'cards', colField: 'status', source: { rules: [{ field: 'type', values: ['feature'] }], items: [] } } }))
await deny('a kanban holding something else', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { ...kanban, holds: 'people' } }))
await allow('a kanban by a made type’s choices (D-499 phase 8)', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { ...kanban, holds: 'cards', colField: 'ct-deal:stage', rowField: 'ct-deal:deal-size' } }))
await deny('a kanban by a field with no type', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { ...kanban, holds: 'cards', colField: 'deal:stage' } }))
await deny('a kanban by a path, not a field', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { ...kanban, holds: 'cards', colField: 'ct-deal:a.b' } }))
await deny('a kanban whose columns come from a card type', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { ...kanban, holds: 'cards', colField: 'type' } }))
await deny('a kanban whose cards come from a source without rules', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { ...kanban, holds: 'cards', source: { items: [] } } }))
await allow('a kanban of features, effort × impact, its corners named (D-269)', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { ...kanban, holds: 'cards', colField: 'effort', rowField: 'impact', names: [{ col: 'S', row: 'high', name: 'quick wins', tone: 'good' }, { col: 'L', row: 'low', name: 'money pits', tone: 'bad' }] } }))
await deny('a kanban whose rows come from a card type', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { ...kanban, holds: 'cards', rowField: 'type' } }))
await deny('a kanban whose box names are not a list', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { ...kanban, holds: 'cards', rowField: 'impact', names: 'quick wins' } }))
await allow('a kanban column with a limit (D-256)', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, kind: 'kanban', kanban: { cols: [{ id: 'k1', name: 'doing', limit: 3 }] } }))
await deny('a task with a checklist that is not a list', () => addDoc(sub(bob.fs, 'tasks'), { ...task, checks: 'all of it' }))
// A card on another plane (D-281): `places/{planeId}_{cardId}`.
const place = { planeId: 'p2', cardId: 'f1', type: 'feature', x: 50, y: 75, createdAt: 1 }
const placeRef = (who, id = 'p2_f1') => doc(sub(who.fs, 'places'), id)
await allow('a card placed on another plane', () => setDoc(placeRef(bob), place))
await allow('a placed card moved there', () => updateDoc(placeRef(bob), { x: 100, y: 0 }))
await allow('a placed card folded there only', () => updateDoc(placeRef(bob), { folded: true }))
await allow('a package placed on another plane', () => setDoc(placeRef(bob, 'p2_pk1'), { ...place, cardId: 'pk1', type: 'package' }))
await deny('a place whose id is not its plane and card', () => setDoc(placeRef(bob, 'p3_f1'), place))
await deny('a place whose id is made up', () => addDoc(sub(bob.fs, 'places'), place))
await deny('a place of an unknown kind of card', () => setDoc(placeRef(bob), { ...place, type: 'note' }))
await deny('a place without a spot', () => setDoc(placeRef(bob), { planeId: 'p2', cardId: 'f1', type: 'feature', createdAt: 1 }))
await deny('a place with a title of its own', () => setDoc(placeRef(bob), { ...place, title: 'Mine' }))
await deny('a place folded with a string', () => updateDoc(placeRef(bob), { folded: 'yes' }))
await allow('a member reads the places', () => getDocs(sub(alice.fs, 'places')))
await allow('a card taken off another plane', () => deleteDoc(placeRef(bob, 'p2_pk1')))
// Several canvases (D-302): `canvases/{id}`, and which one a piece or the canvas's text is on.
const canvasDoc = { name: 'Engineering', order: 1, createdAt: 1, createdBy: 'bob' }
await allow('a canvas', () => setDoc(doc(sub(bob.fs, 'canvases'), 'c1'), canvasDoc))
await allow('the first canvas named', () => setDoc(doc(sub(bob.fs, 'canvases'), 'main'), { name: 'Marketing', order: 0, createdAt: 1 }))
await allow('a canvas renamed and moved', () => updateDoc(doc(sub(bob.fs, 'canvases'), 'c1'), { name: 'Build', order: 2 }))
await deny('a canvas without a name', () => setDoc(doc(sub(bob.fs, 'canvases'), 'c2'), { ...canvasDoc, name: '' }))
await deny('a canvas with too long a name', () => setDoc(doc(sub(bob.fs, 'canvases'), 'c2'), { ...canvasDoc, name: 'x'.repeat(61) }))
await deny('a canvas without an order', () => setDoc(doc(sub(bob.fs, 'canvases'), 'c2'), { name: 'x', createdAt: 1 }))
await deny('a canvas with a field nobody knows', () => setDoc(doc(sub(bob.fs, 'canvases'), 'c2'), { ...canvasDoc, roles: {} }))
await allow('a member reads the canvases', () => getDocs(sub(alice.fs, 'canvases')))
await allow('a plane on another canvas', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, canvasId: 'c1' }))
await deny('a piece on a canvas named by a number', () => addDoc(sub(bob.fs, 'pieces'), { ...piece, canvasId: 7 }))
await allow('a heading on another canvas', () => addDoc(sub(bob.fs, 'labels'), { text: 'Plan', pieceId: 'canvas', canvasId: 'c1', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await deny('text on a plane saying a canvas', () => addDoc(sub(bob.fs, 'labels'), { text: 'Plan', pieceId: 'p1', canvasId: 'c1', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await allow('a canvas deleted', () => deleteDoc(doc(sub(bob.fs, 'canvases'), 'c1')))
// A piece on another canvas too (D-302's session 3): `pieceSpots/{canvasId}_{pieceId}`.
const spot = { canvasId: 'c1', pieceId: 'p1', x: 100, y: -50, createdAt: 1 }
const spotRef = (who, id = 'c1_p1') => doc(sub(who.fs, 'pieceSpots'), id)
await allow('a piece put on another canvas too', () => setDoc(spotRef(bob), spot))
await allow('a shared piece moved there', () => updateDoc(spotRef(bob), { x: 0, y: 0 }))
await deny('a spot whose id is not its canvas and piece', () => setDoc(spotRef(bob, 'c2_p1'), spot))
await deny('a spot whose id is made up', () => addDoc(sub(bob.fs, 'pieceSpots'), spot))
await deny('a spot with a size of its own', () => setDoc(spotRef(bob), { ...spot, w: 400 }))
await deny('a spot without a place', () => setDoc(spotRef(bob), { canvasId: 'c1', pieceId: 'p1', createdAt: 1 }))
await allow('a member reads the spots', () => getDocs(sub(alice.fs, 'pieceSpots')))
await allow('a piece taken off another canvas', () => deleteDoc(spotRef(bob)))
// Cards on a plane (D-187).
await allow('an idea on a plane', () => addDoc(cards(bob.fs), { type: 'idea', title: '', pieceId: 'p1', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await allow('a competitor on a plane', () => addDoc(cards(bob.fs), { type: 'competitor', title: 'Crewly', pieceId: 'p1', x: 25, y: 50, createdAt: 1, updatedAt: 1 }))
await deny('a card with a numeric plane', () => addDoc(cards(bob.fs), { type: 'idea', title: '', pieceId: 5, x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
// Text anywhere in the workspace (D-188).
await allow('a heading on the canvas', () => addDoc(sub(bob.fs, 'labels'), { text: 'Plan', pieceId: 'canvas', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await allow('a big section on the canvas', () => addDoc(sub(bob.fs, 'labels'), { text: 'Q1', kind: 'section', pieceId: 'canvas', x: 0, y: 0, w: 4800, h: 3000, createdAt: 1, updatedAt: 1 }))
await allow('a sticky note on a plane', () => addDoc(sub(bob.fs, 'labels'), { text: 'ask Bob', kind: 'sticky', pieceId: 'p1', uid: bob.uid, author: 'Bob', x: 0, y: 0, w: 200, createdAt: 1, updatedAt: 1 }))
await deny('text with a numeric space', () => addDoc(sub(bob.fs, 'labels'), { text: 'x', pieceId: 3, x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await allow('a link from a package', () => addDoc(sub(bob.fs, 'edges'), { fromId: 'k1', fromType: 'package', toId: 'p1', toType: 'problem', kind: 'solves' }))
// Status and evidence (D-137).
// In its values since D-538 phase 4 step 5's move; on top no more.
await allow('problem with a validation status', () => addDoc(cards(bob.fs), { ...card, type: 'problem', values: { validation: 'testing' } }))
await deny('problem with its status on top, as kept before the move', () => addDoc(cards(bob.fs), { ...card, type: 'problem', validation: 'testing' }))
const ev = { nodeId: 'p1', nodeType: 'problem', kind: 'interview', text: 'We lose three shifts a week', stance: 'supports', createdAt: 1, updatedAt: 1 }
await allow('evidence on a problem', () => addDoc(sub(bob.fs, 'evidence'), { ...ev, source: 'Anna, café owner', date: '2026-10-12' }))
await deny('evidence without text', () => addDoc(sub(bob.fs, 'evidence'), { ...ev, text: '' }))
await deny('evidence on a feature', () => addDoc(sub(bob.fs, 'evidence'), { ...ev, nodeType: 'feature' }))
await allow("evidence on a card of a workspace's own type (D-525)", () => addDoc(sub(bob.fs, 'evidence'), { ...ev, nodeType: 'ct-complaint' }))
await deny('evidence on a type that is no card type', () => addDoc(sub(bob.fs, 'evidence'), { ...ev, nodeType: 'constructor' }))
await deny('evidence with an unknown stance', () => addDoc(sub(bob.fs, 'evidence'), { ...ev, stance: 'maybe' }))
await deny('evidence with a free-text date', () => addDoc(sub(bob.fs, 'evidence'), { ...ev, date: 'last week' }))
// Criteria (D-133): a short list on the feature, scored per cell.
const crit = (n) => Array.from({ length: n }, (_, i) => ({ id: `c${i}`, text: `must ${i}` }))
await allow('feature with criteria', () => addDoc(cards(bob.fs), { ...feature, criteria: crit(3) }))
await deny('feature with more than 8 criteria', () => addDoc(cards(bob.fs), { ...feature, criteria: crit(9) }))
await deny('feature with criteria that are not a list', () => addDoc(cards(bob.fs), { ...feature, criteria: 'trace' }))
// Whether its type is judged is the app's to read (D-538 phase 4 step 5).
await allow('an idea with criteria, the app reading whether its type is judged', () => addDoc(cards(bob.fs), { ...idea, criteria: crit(1) }))
const compRef = await addDoc(cards(alice.fs), { type: 'competitor', title: 'Rival', values: { url: 'https://rival.example' }, pieceId: 'p1', x: 0, y: 0, createdAt: 1, updatedAt: 1 })
await allow('competitor', () => getDoc(compRef))
await deny('competitor without a name', () => addDoc(cards(bob.fs), { type: 'competitor', values: { url: 'x' }, pieceId: 'p1', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await deny('competitor on no plane (1.0, D-248)', () => addDoc(cards(bob.fs), { type: 'competitor', title: 'x', createdAt: 1, updatedAt: 1 }))
// A competitor's features are rows in `items` (step 2.5), their fields in `values`.
const featureRow = (values = {}, more = {}) => ({ cardId: compRef.id, list: 'features', values: { name: 'SSO', ...values }, createdAt: 1, updatedAt: 1, ...more })
await allow('competitor feature', () => addDoc(sub(bob.fs, 'items'), featureRow({ category: 'auth' })))
await allow('competitor feature with availability and source', () => addDoc(sub(bob.fs, 'items'), featureRow({ availability: 'enterprise', url: 'https://rival.example/sso' })))
await deny('competitor feature without its competitor', () => addDoc(sub(bob.fs, 'items'), (({ cardId: _c, ...r }) => r)(featureRow())))
await deny('competitor feature with a category past 100', () => addDoc(sub(bob.fs, 'items'), featureRow({ category: 'x'.repeat(101) })))
const cell = (id, data) => writeBatch(bob.fs).set(doc(sub(bob.fs, 'comparisons'), id), data).commit()
await allow('a match keyed by feature_competitor', () => cell(`f1_${compRef.id}`, { featureId: 'f1', competitorId: compRef.id }))
// Which of theirs one matches is on the row (`ours`, D-538 phase 4 step 4.4), no more on the comparison (step 5).
await deny("a comparison naming a competitor's row", () => cell(`f2_${compRef.id}`, { featureId: 'f2', competitorId: compRef.id, competitorFeatureId: 'cf1' }))
await deny('a match with a free id', () => cell('random', { featureId: 'f1', competitorId: compRef.id }))
await allow('matrix cell with criterion scores', () => cell(`f3_${compRef.id}`, { featureId: 'f3', competitorId: compRef.id, criteria: { c0: 'met', c1: 'part', c2: 'no' }, updatedAt: 1 }))
await deny('matrix cell with an unknown criterion score', () => cell(`f4_${compRef.id}`, { featureId: 'f4', competitorId: compRef.id, criteria: { c0: 'maybe' }, updatedAt: 1 }))
await deny('matrix cell with criteria that are not a map', () => cell(`f5_${compRef.id}`, { featureId: 'f5', competitorId: compRef.id, criteria: ['met'], updatedAt: 1 }))
await allow('edge between an idea and a feature', () => addDoc(sub(bob.fs, 'edges'), { fromId: 'a', fromType: 'feature', toId: 'b', toType: 'idea', kind: 'inspired-by' }))
await deny('edge to itself', () => addDoc(sub(bob.fs, 'edges'), { fromId: 'a', fromType: 'idea', toId: 'a', toType: 'idea', kind: 'relates' }))
await deny('edge with an unknown node type', () => addDoc(sub(bob.fs, 'edges'), { fromId: 'a', fromType: 'user', toId: 'b', toType: 'idea', kind: 'relates' }))
await deny('the retired domains (D-048)', () => addDoc(sub(bob.fs, 'domains'), { name: 'Dev tools', createdAt: 1 }))
await allow('competitor moved on its plane', () => updateDoc(compRef, { x: 2, y: 3 }))
await deny('competitor with a text position', () => updateDoc(compRef, { x: 'left' }))
await allow('competitor with tags (D-056)', () => updateDoc(compRef, { tags: ['direct', 'enterprise'] }))
await deny('competitor with tags as a string', () => updateDoc(compRef, { tags: 'direct' }))
await allow('competitor with regions (D-145)', () => updateDoc(compRef, { 'values.regions': ['US', 'Germany'] }))
await deny('competitor with regions beside its values, as its old collection kept them', () => updateDoc(compRef, { regions: ['US'] }))
await allow('edge tagging an idea for a customer', () => addDoc(sub(bob.fs, 'edges'), { fromId: 'a', fromType: 'idea', toId: 'c', toType: 'customer', kind: 'for' }))
await allow('edge from an idea to a problem', () => addDoc(sub(bob.fs, 'edges'), { fromId: 'a', fromType: 'idea', toId: 'p', toType: 'problem', kind: 'solves' }))
// Labels: text on the board (D-050). Groups are retired (D-049).
await deny('text in no space (1.0, D-248)', () => addDoc(sub(bob.fs, 'labels'), { text: 'x', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await allow('text label', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'COMPETITORS', x: 0, y: 5, createdAt: 1, updatedAt: 1 }))
await allow('text label as a note', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'check pricing', size: 'note', x: 0, y: 4, createdAt: 1, updatedAt: 1 }))
await allow('the project title block', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: '', kind: 'title', x: 0, y: 8, createdAt: 1, updatedAt: 1 }))
await allow('a section (D-130)', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'Onboarding', kind: 'section', x: 0, y: 0, w: 14, h: 9, createdAt: 1, updatedAt: 1 }))
await allow('an H3 in bold italic caps (D-130)', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'Pricing', size: 'minor', bold: true, italic: true, caps: true, x: 0, y: 2, createdAt: 1, updatedAt: 1 }))
await deny('text with italic as a string', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x', italic: 'yes', x: 0, y: 2, createdAt: 1, updatedAt: 1 }))
await deny('a section without a size', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'Onboarding', kind: 'section', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await deny('a section with a negative width', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x', kind: 'section', x: 0, y: 0, w: -2, h: 4, createdAt: 1, updatedAt: 1 }))
await deny('a section with a text height', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x', kind: 'section', x: 0, y: 0, w: 2, h: 'tall', createdAt: 1, updatedAt: 1 }))
await deny('a label of an unknown kind', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x', kind: 'banner', x: 0, y: 4, createdAt: 1, updatedAt: 1 }))
await deny('text label with an unknown size', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x', size: 'huge', x: 0, y: 4, createdAt: 1, updatedAt: 1 }))
await deny('label without a position', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x', createdAt: 1, updatedAt: 1 }))
await deny('label with a numeric text', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 3, x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
// Paragraphs, turned text, small lines (D-156); a section's name up its left edge (D-157).
await allow('a long paragraph (D-156)', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x'.repeat(3000), size: 'note', w: 6.25, x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await deny('a heading as long as a paragraph', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x'.repeat(300), x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await deny('a paragraph over 4000', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x'.repeat(4001), size: 'note', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await allow('text turned a quarter with a small line', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'Early adopters', rotate: 90, kicker: '01 who', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await deny('text turned 45', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x', rotate: 45, x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await deny('a small line over 60', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x', kicker: 'k'.repeat(61), x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await allow('a section named up its left edge (D-157)', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'Ideas', kind: 'section', side: 'left', x: 0, y: 0, w: 10, h: 6, createdAt: 1, updatedAt: 1 }))
await deny('a section named on its right edge', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'Ideas', kind: 'section', side: 'right', x: 0, y: 0, w: 10, h: 6, createdAt: 1, updatedAt: 1 }))
await allow('a large paragraph (D-160)', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x', size: 'note', scale: 'large', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await allow('a medium paragraph (D-161)', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x', size: 'note', scale: 'medium', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await deny('a paragraph at a huge size', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x', size: 'note', scale: 'huge', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
// Sticky notes (D-158): long text, signed.
await allow('a sticky note, signed', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x'.repeat(2000), kind: 'sticky', uid: 'bob', author: 'Bob', w: 3.125, x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await deny('a sticky note over 4000', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x'.repeat(4001), kind: 'sticky', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await allow('a sticky note folded', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x', kind: 'sticky', folded: true, x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await deny('a sticky note folded by a word', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x', kind: 'sticky', folded: 'yes', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await deny('a sticky note signed with a number', () => addDoc(sub(bob.fs, 'labels'), { pieceId: 'canvas', text: 'x', kind: 'sticky', author: 7, x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await deny('the retired groups (D-049)', () => addDoc(sub(bob.fs, 'groups'), { name: 'Pricing', x: 0, y: 0, w: 6, h: 4, createdAt: 1, updatedAt: 1 }))
await deny('the retired attachments (D-248)', () => setDoc(doc(bob.fs, 'workspaces', wid, 'attachments', 'a1'), { nodeId: 'n1', nodeType: 'idea', name: 'a.pdf', contentType: 'application/pdf', size: 1, path: `workspaces/${wid}/attachments/a1/a.pdf`, uid: bob.uid, createdAt: 1 }))
await deny('member promotes self to owner', () => join(bob, { [`roles.${bob.uid}`]: 'owner' }))
await deny('member takes ownership', () => join(bob, { ownerId: bob.uid }))
await deny('member adds someone else', () => join(bob, { memberIds: arrayUnion(carol.uid) }))
await deny('member changes the invite code', () => join(bob, { inviteCode: 'BOBCODE2' }))
await deny('member deletes workspace', () => writeBatch(bob.fs).delete(doc(bob.fs, 'workspaces', wid)).commit())

// The assistant's workspace key and usage log (D-079).
const aiConfig = (fs) => doc(fs, 'workspaces', wid, 'ai', 'config')
// D-434: written by the functions only (setWorkspaceKey, setWorkspaceAi), so every change is in the audit log.
await seed(`workspaces/${wid}/ai/config`, { access: 'chosen', allowed: [bob.uid], allowedModels: ['gpt-6.1-terra'] })
await allow('member reads the key settings', () => getDoc(aiConfig(bob.fs)))
await deny('outsider reads the key settings', () => getDoc(aiConfig(carol.fs)))
await deny('owner changes who may use the key on the client', () => updateDoc(aiConfig(alice.fs), { access: 'everyone' }))
await deny('owner sets the models on the client', () => updateDoc(aiConfig(alice.fs), { allowedModels: ['gpt-6.2-sol'] }))
await deny('owner sets a limit on the client', () => updateDoc(aiConfig(alice.fs), { limits: { person: 999999 } }))
await deny('member lets themselves use the key', () => updateDoc(aiConfig(bob.fs), { allowed: [bob.uid, carol.uid] }))
await deny('owner fakes a key on the client', () => updateDoc(aiConfig(alice.fs), { hasKey: true, keyHint: 'sk-…abcd' }))
// The ledger and the audit log (D-434).
await seed(`aiMeters/ws_${wid}_${bob.uid}_2026-11`, { source: 'workspace', uid: bob.uid, wid, month: '2026-11', spent: 1, reserved: 0 })
await seed(`aiMeters/ws_${wid}_total_2026-11`, { source: 'workspace', uid: null, wid, month: '2026-11', spent: 1, reserved: 0 })
await seed(`aiMeters/own_${bob.uid}_2026-11`, { source: 'own', uid: bob.uid, wid: null, month: '2026-11', spent: 1, reserved: 0 })
await seed('aiCalls/k1', { source: 'workspace', uid: bob.uid, wid, model: 'gpt-6.1-terra', status: 'done', cost: 1 })
await seed('audit/000000000001', { what: 'workspace key set', by: alice.uid, wid, seq: 1 })
await seed('audit/000000000002', { what: 'lab key set', by: alice.uid, seq: 2 })
await allow('a person reads their meter', () => getDoc(doc(bob.fs, 'aiMeters', `ws_${wid}_${bob.uid}_2026-11`)))
await allow("an owner reads a member's meter on the workspace key", () => getDoc(doc(alice.fs, 'aiMeters', `ws_${wid}_${bob.uid}_2026-11`)))
await allow("an owner lists the workspace's meters", () => getDocs(query(collection(alice.fs, 'aiMeters'), where('wid', '==', wid), where('source', '==', 'workspace'))))
await deny("a member reads the workspace's total", () => getDoc(doc(bob.fs, 'aiMeters', `ws_${wid}_total_2026-11`)))
await deny("an owner reads a member's own-key meter", () => getDoc(doc(alice.fs, 'aiMeters', `own_${bob.uid}_2026-11`)))
await deny('a person writes their meter', () => updateDoc(doc(bob.fs, 'aiMeters', `ws_${wid}_${bob.uid}_2026-11`), { spent: 0 }))
await allow("an owner reads a call on the workspace key", () => getDoc(doc(alice.fs, 'aiCalls', 'k1')))
await deny("an outsider reads it", () => getDoc(doc(carol.fs, 'aiCalls', 'k1')))
await allow("an owner reads the workspace's audit entries", () => getDoc(doc(alice.fs, 'audit', '000000000001')))
await deny('a member reads them', () => getDoc(doc(bob.fs, 'audit', '000000000001')))
await deny("anyone reads an entry that isn't a workspace's", () => getDoc(doc(alice.fs, 'audit', '000000000002')))
await deny('an owner writes an entry', () => setDoc(doc(alice.fs, 'audit', '000000000003'), { what: 'x', wid }))
await deny('owner reads the encrypted key', () => getDoc(doc(alice.fs, 'aiSecrets', wid)))
await deny('owner writes the encrypted key', () => setDoc(doc(alice.fs, 'aiSecrets', wid), { data: 'x' }))

const usage = (fs) => collection(fs, 'workspaces', wid, 'aiUsage')
const entry = (who, extra = {}) => ({
  uid: who.uid, name: 'Bob', keySource: 'own', task: 'chat', model: 'gpt-6-luna',
  inputTokens: 1200, cachedTokens: 0, outputTokens: 80, reasoningTokens: 0, webSearches: 0,
  tools: [], status: 'done', ms: 900, at: Date.now(), ...extra,
})
const bobOwn = await addDoc(usage(bob.fs), entry(bob))
await allow('member logs an own-key call', () => getDoc(bobOwn))
await deny('member logs a call as someone else', () => addDoc(usage(bob.fs), entry(alice)))
await deny('member logs a workspace-key call (server only)', () => addDoc(usage(bob.fs), entry(bob, { keySource: 'workspace' })))
await deny('usage with negative tokens', () => addDoc(usage(bob.fs), entry(bob, { inputTokens: -1 })))
await deny('usage with the message text', () => addDoc(usage(bob.fs), entry(bob, { prompt: 'secret plans' })))
await deny('outsider logs usage', () => addDoc(usage(carol.fs), entry(carol)))
await deny('member edits a usage entry', () => updateDoc(bobOwn, { outputTokens: 1 }))
await deny('member deletes a usage entry', () => writeBatch(bob.fs).delete(bobOwn).commit())
await deny("owner reads someone's own-key usage", () => getDoc(doc(alice.fs, bobOwn.path)))
// Workspace-key entries are written by the server (admin); the emulator's `owner` token stands in for it.
const adminAdd = async (id, data) => {
  const fields = Object.fromEntries(Object.entries(data).map(([k, v]) => [k,
    Array.isArray(v) ? { arrayValue: {} } : typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v }]))
  const r = await fetch(`http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents/workspaces/${wid}/aiUsage?documentId=${id}`, {
    method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }),
  })
  if (!r.ok) throw new Error(await r.text())
}
await adminAdd('bobShared', entry(bob, { keySource: 'workspace' }))
await allow("owner reads a member's workspace-key usage", () => getDoc(doc(alice.fs, 'workspaces', wid, 'aiUsage', 'bobShared')))
await allow('member reads their own workspace-key usage', () => getDoc(doc(bob.fs, 'workspaces', wid, 'aiUsage', 'bobShared')))
await allow('owner lists workspace-key usage', () => getDocs(query(usage(alice.fs), where('keySource', '==', 'workspace'))))
await allow('member lists their own usage', () => getDocs(query(usage(bob.fs), where('uid', '==', bob.uid))))
await deny('member lists everyone\'s usage', () => getDocs(usage(bob.fs)))
await deny('member lists workspace-key usage', () => getDocs(query(usage(bob.fs), where('keySource', '==', 'workspace'))))

// Research reports (D-090) are gone: no rule for them, so nothing reads or writes one.
await deny('nobody reads the old reports', () => getDocs(query(collection(bob.fs, 'workspaces', wid, 'reports'), where('uid', '==', bob.uid))))
await deny('nobody writes a report', () => setDoc(doc(bob.fs, 'workspaces', wid, 'reports', 'r1'), { title: 'x', uid: bob.uid }))

// Roles (D-098): viewers read only; any number of owners, never none.
const role = (who, uid, r) => join(who, { [`roles.${uid}`]: r })
await allow('owner makes a member a viewer', () => role(alice, dave.uid, 'viewer'))
await allow('viewer reads the cards', () => getDocs(cards(dave.fs)))
await deny('viewer creates an idea', () => addDoc(cards(dave.fs), { type: 'idea', title: 'x', pieceId: 'p1', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
await deny('viewer puts a plane on the canvas (D-176)', () => addDoc(sub(dave.fs, 'pieces'), { kind: 'plane', x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }))
await allow('viewer reads the canvas', () => getDocs(sub(dave.fs, 'pieces')))
await deny('viewer fills a matrix cell (D-204)', () => setDoc(doc(sub(dave.fs, 'cells'), 'm1_f9_a1'), { matrixId: 'm1', row: 'f9', col: 'a1', value: 'no', updatedAt: 1 }))
await allow('viewer reads the matrices\' cells', () => getDocs(sub(dave.fs, 'cells')))
await deny('viewer places a card on another plane (D-281)', () => setDoc(doc(sub(dave.fs, 'places'), 'p3_f1'), { planeId: 'p3', cardId: 'f1', type: 'feature', x: 0, y: 0, createdAt: 1 }))
await deny('viewer moves a placed card', () => updateDoc(doc(sub(dave.fs, 'places'), 'p2_f1'), { x: 5 }))
await deny('viewer takes a card off a plane', () => deleteDoc(doc(sub(dave.fs, 'places'), 'p2_f1')))
await allow('viewer reads the places', () => getDocs(sub(dave.fs, 'places')))
await deny('viewer adds a canvas (D-302)', () => setDoc(doc(sub(dave.fs, 'canvases'), 'c9'), { name: 'Mine', order: 9, createdAt: 1 }))
await allow('viewer reads the canvases', () => getDocs(sub(dave.fs, 'canvases')))
await deny('viewer puts a piece on another canvas', () => setDoc(doc(sub(dave.fs, 'pieceSpots'), 'c1_p1'), { canvasId: 'c1', pieceId: 'p1', x: 0, y: 0, createdAt: 1 }))
await deny('viewer deletes an idea', async () => {
  const one = (await getDocs(cards(dave.fs))).docs[0]
  await deleteDoc(doc(dave.fs, one.ref.path))
})
await deny('viewer renames the workspace', () => join(dave, { name: 'Mine' }))
await deny('viewer uploads a file', () => uploadBytes(file(dave, 'v.pdf'), pdf, { contentType: 'application/pdf' }))
await deny('viewer makes themselves an editor', () => role(dave, dave.uid, 'editor'))
await deny('owner gives an unknown role', () => role(alice, dave.uid, 'admin'))
await deny('owner gives a role to someone outside', () => role(alice, erin.uid, 'editor'))

// Members directory (D-098).
const memberDoc = (fs, uid) => doc(fs, 'workspaces', wid, 'members', uid)
const member = (name, extra = {}) => ({ name, email: `${name}@example.com`, joinedAt: 1, ...extra })
await allow('member writes their own entry', () => setDoc(memberDoc(dave.fs, dave.uid), member('dave')))
await deny("member writes someone else's entry", () => setDoc(memberDoc(dave.fs, bob.uid), member('bob')))
await allow('owner writes an entry for someone they let in', () => setDoc(memberDoc(alice.fs, bob.uid), member('bob')))
await deny('entry with an unknown field', () => setDoc(memberDoc(dave.fs, dave.uid), member('dave', { role: 'owner' })))
await allow('member lists the members', () => getDocs(collection(bob.fs, 'workspaces', wid, 'members')))
await deny('outsider lists the members', () => getDocs(collection(erin.fs, 'workspaces', wid, 'members')))

// Documents (D-232): every file the workspace keeps; private until shared; content in content/body.
const docsCol = (fs) => collection(fs, 'workspaces', wid, 'documents')
const docDoc = (fs, id) => doc(fs, 'workspaces', wid, 'documents', id)
const docBody = (fs, id) => doc(fs, 'workspaces', wid, 'documents', id, 'content', 'body')
const docOf = (who, extra = {}) => ({ kind: 'markdown', title: 'Interviews', excerpt: 'Six owners', origin: 'upload', uid: who.uid, name: 'x', shared: false, contentType: 'text/markdown', size: 12, words: 2, createdAt: 1, updatedAt: 1, ...extra })
const saveDoc = (who, id, extra, b = { text: '# Interviews\nSix owners' }) => {
  const w = writeBatch(who.fs)
  w.set(docDoc(who.fs, id), docOf(who, extra))
  w.set(docBody(who.fs, id), b)
  return w.commit()
}
await allow('member uploads a .md as a document', () => saveDoc(bob, 'd1'))
await allow('viewer uploads their own document', () => saveDoc(dave, 'd2'))
await deny('member adds a document as someone else', () => saveDoc(bob, 'd3', { uid: dave.uid }))
await deny('outsider adds a document', () => saveDoc(carol, 'd4'))
await deny('document of an unknown kind', () => saveDoc(bob, 'd5', { kind: 'video' }))
await deny('document with an unknown field', () => saveDoc(bob, 'd6', { secret: 1 }))
await deny('document with an empty title', () => saveDoc(bob, 'd7', { title: '' }))
await deny('document body over 900 000 characters', () => saveDoc(bob, 'd8', {}, { text: 'x'.repeat(900001) }))
await deny('document file outside its own folder', () => saveDoc(bob, 'd9', { kind: 'pdf', contentType: 'application/pdf', path: `workspaces/${wid}/documents/other/a.pdf` }))
await allow('document file in its own folder', () => saveDoc(bob, 'd10', { kind: 'pdf', contentType: 'application/pdf', path: `workspaces/${wid}/documents/d10/a.pdf` }, {}))
await allow('author reads their private document and its text', async () => { await getDoc(docDoc(bob.fs, 'd1')); await getDoc(docBody(bob.fs, 'd1')) })
await deny('another member reads a private document', () => getDoc(docDoc(alice.fs, 'd1')))
await deny("another member reads a private document's text", () => getDoc(docBody(alice.fs, 'd1')))
await allow('member opens a text not on the server yet (it reads as missing)', () => getDoc(docBody(alice.fs, 'not-yet')))
await deny('outsider opens a text not on the server yet', () => getDoc(docBody(carol.fs, 'not-yet')))
await allow('member reads a document not there yet', () => getDoc(docDoc(alice.fs, 'nothing')))
await deny('member lists every document', () => getDocs(docsCol(alice.fs)))
await allow('member lists the shared documents', () => getDocs(query(docsCol(alice.fs), where('shared', '==', true))))
await allow('member lists their own documents', () => getDocs(query(docsCol(bob.fs), where('uid', '==', bob.uid))))
await deny('another member shares it', () => updateDoc(docDoc(alice.fs, 'd1'), { shared: true }))
await deny('author changes its kind', () => updateDoc(docDoc(bob.fs, 'd1'), { kind: 'pdf' }))
await allow('author shares and renames it', () => updateDoc(docDoc(bob.fs, 'd1'), { shared: true, title: 'Owner interviews', updatedAt: 2 }))
await allow("member reads a shared document's text", () => getDoc(docBody(alice.fs, 'd1')))
await deny('outsider reads a shared document', () => getDoc(docDoc(carol.fs, 'd1')))
await deny('another member deletes a shared document', () => deleteDoc(docDoc(dave.fs, 'd1')))
await allow('owner deletes a shared document with its text', () => { const w = writeBatch(alice.fs); w.delete(docBody(alice.fs, 'd1')); w.delete(docDoc(alice.fs, 'd1')); return w.commit() })
await allow("owner's undo restores someone's shared document", () => saveDoc(alice, 'd1', { uid: bob.uid, shared: true }))
await deny('owner restores someone else\'s document as private', () => saveDoc(alice, 'd11', { uid: bob.uid }))
await deny('a document from the old reports\' move (origin moved, gone)', () => saveDoc(alice, 'd12', { kind: 'report', origin: 'moved', uid: bob.uid, shared: true, reportKind: 'research', sections: 1, sources: 1 }, { answer: 'Small.', sections: [], implications: [], openQuestions: [], sources: [] }))
// Documents' files in Storage (D-425): the file goes up before its summary; who sees the summary reads the file.
const file = (who, id, name) => fileRef(who.st, `workspaces/${wid}/documents/${id}/${name}`)
const pdf = new Uint8Array(2048)
const asPdf = { contentType: 'application/pdf' }
const fileDoc = (who, id, extra = {}) => saveDoc(who, id, { kind: 'pdf', contentType: 'application/pdf', size: 2048, path: `workspaces/${wid}/documents/${id}/plan.pdf`, ...extra }, {})
await allow('member uploads a file before its summary', () => uploadBytes(file(bob, 'p1', 'plan.pdf'), pdf, asPdf))
await allow('an image and its thumbnail', async () => { await uploadBytes(file(bob, 'i1', 'shot.png'), pdf, { contentType: 'image/png' }); await uploadBytes(file(bob, 'i1', 'thumb.webp'), pdf, { contentType: 'image/webp' }) })
await deny('outsider uploads a file', () => uploadBytes(file(carol, 'p2', 'plan.pdf'), pdf, asPdf))
await deny('a file of a kind no document keeps', () => uploadBytes(file(bob, 'p3', 'page.html'), pdf, { contentType: 'text/html' }))
await deny('a file over 10 MB', () => uploadBytes(file(bob, 'p4', 'big.pdf'), new Uint8Array(10 * 1024 * 1024 + 1), asPdf))
await deny('a file written over', () => uploadBytes(file(bob, 'p1', 'plan.pdf'), pdf, asPdf))
await deny('a file outside a document', () => uploadBytes(fileRef(bob.st, `workspaces/${wid}/plan.pdf`), pdf, asPdf))
await deny('nobody reads a file with no summary', () => getBytes(file(bob, 'p1', 'plan.pdf')))
await allow('its summary written after', () => fileDoc(bob, 'p1'))
await allow('author reads their private file', () => getBytes(file(bob, 'p1', 'plan.pdf')))
await deny('another member reads a private file', () => getBytes(file(alice, 'p1', 'plan.pdf')))
await deny("a member puts a file under someone else's document", () => uploadBytes(file(alice, 'p1', 'other.pdf'), pdf, asPdf))
await allow('author shares it', () => updateDoc(docDoc(bob.fs, 'p1'), { shared: true, updatedAt: 2 }))
await allow('another member reads a shared file', () => getBytes(file(alice, 'p1', 'plan.pdf')))
await deny('outsider reads a shared file', () => getBytes(file(carol, 'p1', 'plan.pdf')))
await deny('another member deletes a shared file', () => deleteObject(file(dave, 'p1', 'plan.pdf')))
await allow('owner deletes a shared file', () => deleteObject(file(alice, 'p1', 'plan.pdf')))
await allow('author deletes their own file', async () => { await uploadBytes(file(bob, 'p5', 'plan.pdf'), pdf, asPdf); await fileDoc(bob, 'p5'); await deleteObject(file(bob, 'p5', 'plan.pdf')) })
// A recording (D-519): its own types, up to 50 MB, its wave a few numbers.
const asAudio = { contentType: 'audio/mp4' }
const sound = (who, id, extra = {}) => { const { words: _w, excerpt: _e, ...d } = docOf(who, { kind: 'audio', contentType: 'audio/mp4', size: 2048, duration: 62, peaks: [10, 100, 40], path: `workspaces/${wid}/documents/${id}/talk.m4a`, ...extra }); return setDoc(docDoc(who.fs, id), d) }
await allow('a recording over 10 MB', () => uploadBytes(file(bob, 's1', 'talk.m4a'), new Uint8Array(11 * 1024 * 1024), asAudio))
await deny('a recording over 50 MB', () => uploadBytes(file(bob, 's2', 'talk.m4a'), new Uint8Array(50 * 1024 * 1024 + 1), asAudio))
await deny('a video', () => uploadBytes(file(bob, 's2', 'clip.mp4'), pdf, { contentType: 'video/mp4' }))
await allow('its summary, its length and wave', () => sound(bob, 's1', { size: 11 * 1024 * 1024 }))
await deny('a recording said to be bigger than it may', () => sound(bob, 's3', { size: 52428801 }))
await deny('a recording without its file', () => { const { path: _p, words: _w, ...d } = docOf(bob, { kind: 'audio', contentType: 'audio/mp4' }); return setDoc(docDoc(bob.fs, 's3'), d) })
await deny('a recording of a type that is no sound', () => sound(bob, 's3', { contentType: 'application/pdf' }))
await deny('a sound said to be an image', () => setDoc(docDoc(bob.fs, 's3'), { ...docOf(bob, { kind: 'image', contentType: 'audio/mp4' }) }))
await deny('a wave of more bars than kept', () => sound(bob, 's3', { peaks: Array(201).fill(1) }))
await deny('a wave on a .md', () => saveDoc(bob, 's4', { peaks: [1] }))
// An Office document (D-529): its own types, a file card, its file in Storage.
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const officeDoc = (who, id, extra = {}) => { const { words: _w, excerpt: _e, ...d } = docOf(who, { kind: 'file', contentType: DOCX, size: 2048, path: `workspaces/${wid}/documents/${id}/plan.docx`, ...extra }); return setDoc(docDoc(who.fs, id), d) }
await allow('a Word file uploaded', () => uploadBytes(file(bob, 'o1', 'plan.docx'), pdf, { contentType: DOCX }))
await allow('a CSV uploaded', () => uploadBytes(file(bob, 'o2', 'rows.csv'), pdf, { contentType: 'text/csv' }))
await deny('an Office file over 10 MB', () => uploadBytes(file(bob, 'o3', 'big.docx'), new Uint8Array(10 * 1024 * 1024 + 1), { contentType: DOCX }))
await allow('its summary, a file card', () => officeDoc(bob, 'o1'))
await deny('a file card of a type that is no Office document', () => officeDoc(bob, 'o4', { contentType: 'application/pdf' }))
await deny('an Office document said to be a picture', () => setDoc(docDoc(bob.fs, 'o4'), { ...docOf(bob, { kind: 'image', contentType: DOCX }) }))
await deny('a file card without its file', () => { const { path: _p, words: _w, excerpt: _e, ...d } = docOf(bob, { kind: 'file', contentType: DOCX }); return setDoc(docDoc(bob.fs, 'o5'), d) })
// Evidence from a recording keeps it and the moment.
const heard = (extra) => setDoc(doc(bob.fs, 'workspaces', wid, 'evidence', 'ev-heard'), { nodeId: 'i1', nodeType: 'idea', kind: 'interview', text: 'Ten loaves.', stance: 'supports', createdAt: 1, ...extra })
await allow('evidence with its recording and moment', () => heard({ docId: 's1', t: 84.5 }))
await deny('evidence with a moment of nothing', () => heard({ t: 84 }))
await deny('evidence at a moment before its start', () => heard({ docId: 's1', t: -1 }))
// What is said in it (D-521): the server writes it; a browser only with the recording itself.
const written = { lines: [{ t: 0, text: 'Ten loaves.' }], writing: { state: 'done', run: 'r', by: 'x', at: 1, updatedAt: 1, done: 1, total: 1 } }
const withWords = (who, id, b = written, extra = {}) => {
  const { words: _w, excerpt: _e, ...d } = docOf(who, { kind: 'audio', contentType: 'audio/mp4', size: 2048, duration: 62, words: 2, path: `workspaces/${wid}/documents/${id}/talk.m4a`, ...extra })
  const w = writeBatch(who.fs)
  w.set(docDoc(who.fs, id), d)
  w.set(docBody(who.fs, id), b)
  return w.commit()
}
await deny('its author writes words into a recording', () => setDoc(docBody(bob.fs, 's1'), written))
await allow('a recording brought back with its words', () => withWords(bob, 's5'))
await deny('its words changed after', () => setDoc(docBody(bob.fs, 's5'), { lines: [] }))
await deny('a recording brought back with more lines than kept', () => withWords(bob, 's6', { lines: Array(1501).fill({ t: 0, text: '' }) }))
await deny('a recording brought back with a field nobody knows', () => withWords(bob, 's6', { ...written, by: 'x' }))
await deny('an outsider brings a recording back', () => withWords(carol, 's6'))
await deny('a .md with lines', () => saveDoc(bob, 's6', {}, written))
await deny('another member reads a private recording’s words', () => getDoc(docBody(alice.fs, 's5')))
await deny('nothing else is stored', () => uploadBytes(fileRef(bob.st, 'elsewhere/plan.pdf'), pdf, asPdf))
// Folders of documents (D-415), content like the rest: owners and editors make and change them; a document moved by its author, or by an owner
// or editor once it's shared.
const folderDoc = (fs, id) => doc(fs, 'workspaces', wid, 'folders', id)
const folderOf = (who, extra = {}) => ({ name: 'Research', uid: who.uid, createdAt: 1, updatedAt: 1, ...extra })
await allow('editor makes a folder', () => setDoc(folderDoc(alice.fs, 'f1'), folderOf(alice)))
await allow('a folder in a folder', () => setDoc(folderDoc(alice.fs, 'f2'), folderOf(alice, { name: 'Competitors', parent: 'f1' })))
await deny('viewer makes a folder', () => setDoc(folderDoc(dave.fs, 'f3'), folderOf(dave)))
await deny('a folder without a name', () => setDoc(folderDoc(alice.fs, 'f3'), folderOf(alice, { name: '' })))
await deny('a folder with too long a name', () => setDoc(folderDoc(alice.fs, 'f3'), folderOf(alice, { name: 'x'.repeat(81) })))
await deny('a folder inside itself', () => setDoc(folderDoc(alice.fs, 'f3'), folderOf(alice, { parent: 'f3' })))
await deny('a folder with a field nobody knows', () => setDoc(folderDoc(alice.fs, 'f3'), folderOf(alice, { shared: true })))
await allow('viewer reads the folders', () => getDocs(collection(dave.fs, 'workspaces', wid, 'folders')))

// A bundle installed (D-538 phase 2 step 2, src/model/installed.ts): its version, owner, the ids its keys got, when, by whom.
const installedDoc = (fs, id) => doc(fs, 'workspaces', wid, 'bundles', id)
const installedOf = (who, extra = {}) => ({ version: '1.0', owner: 'northstar', ids: { account: 'ct-account', deal: 'ct-deal' }, at: 1, by: who.uid, ...extra })
await allow('editor records a bundle installed', () => setDoc(installedDoc(alice.fs, 'sales'), installedOf(alice)))
await allow('viewer reads the bundles installed', () => getDocs(collection(dave.fs, 'workspaces', wid, 'bundles')))
await deny('viewer records a bundle installed', () => setDoc(installedDoc(dave.fs, 'research'), installedOf(dave)))
await deny('a bundle installed with no version', () => setDoc(installedDoc(alice.fs, 'research'), installedOf(alice, { version: 'one' })))
await deny('a bundle installed by someone else than North Star', () => setDoc(installedDoc(alice.fs, 'research'), installedOf(alice, { owner: 'acme' })))
await deny('a bundle installed with too many ids', () => setDoc(installedDoc(alice.fs, 'research'), installedOf(alice, { ids: Object.fromEntries(Array.from({ length: 25 }, (_, i) => [`k${i}`, `ct-k${i}`])) })))
await deny('a bundle installed with a field nobody knows', () => setDoc(installedDoc(alice.fs, 'research'), installedOf(alice, { price: 3 })))
await deny('a bundle installed under an id that is not a name', () => setDoc(installedDoc(alice.fs, 'Sales!'), installedOf(alice)))
await allow('editor takes a bundle out', () => deleteDoc(installedDoc(alice.fs, 'sales')))
await deny('outsider reads the folders', () => getDocs(collection(carol.fs, 'workspaces', wid, 'folders')))
await allow('editor renames and moves a folder', () => updateDoc(folderDoc(alice.fs, 'f2'), { name: 'Rivals', parent: deleteField(), updatedAt: 2 }))
await deny('viewer renames a folder', () => updateDoc(folderDoc(dave.fs, 'f2'), { name: 'Mine' }))
await allow('author moves their document into a folder', () => updateDoc(docDoc(bob.fs, 'd1'), { folderId: 'f1', updatedAt: 3 }))
await allow("editor moves someone's shared document", () => updateDoc(docDoc(alice.fs, 'd1'), { folderId: 'f2', updatedAt: 4 }))
await deny("editor moves someone's private document", () => updateDoc(docDoc(alice.fs, 'd2'), { folderId: 'f1' }))
await deny("viewer moves someone's shared document", () => updateDoc(docDoc(dave.fs, 'd1'), { folderId: 'f1' }))
await deny('editor renames a shared document while moving it', () => updateDoc(docDoc(alice.fs, 'd1'), { folderId: 'f1', title: 'Mine' }))
await allow('viewer files their own document', () => updateDoc(docDoc(dave.fs, 'd2'), { folderId: 'f1', updatedAt: 3 }))
await allow('editor deletes a folder', () => deleteDoc(folderDoc(alice.fs, 'f2')))
await deny('viewer deletes a folder', () => deleteDoc(folderDoc(dave.fs, 'f1')))

await allow('author deletes their document', () => { const w = writeBatch(bob.fs); w.delete(docBody(bob.fs, 'd10')); w.delete(docDoc(bob.fs, 'd10')); return w.commit() })
await deny('viewer puts a document on the canvas', () => addDoc(sub(dave.fs, 'pieces'), { kind: 'media', docId: 'd1', x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }))
await allow('editor puts a document on the canvas', () => addDoc(sub(alice.fs, 'pieces'), { kind: 'media', docId: 'd1', x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }))
await deny('a document piece without its document', () => addDoc(sub(alice.fs, 'pieces'), { kind: 'media', x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }))
await deny('the old `document` piece kind, moved to `media` (D-515)', () => addDoc(sub(alice.fs, 'pieces'), { kind: 'document', docId: 'd1', x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }))
await allow('editor puts a documents list on the canvas', () => addDoc(sub(alice.fs, 'pieces'), { kind: 'documents', documents: { view: 'shelf', kinds: ['markdown', 'report'], sort: { col: 'added', desc: true }, pageSize: 10 }, x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }))
await deny('a documents list of an unknown view', () => addDoc(sub(alice.fs, 'pieces'), { kind: 'documents', documents: { view: 'grid' }, x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }))
await allow('a documents list opened onto the canvas (D-234)', () => addDoc(sub(alice.fs, 'pieces'), { kind: 'documents', documents: { view: 'table' }, open: true, x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }))
await allow('a document opened onto the canvas (D-234)', () => addDoc(sub(alice.fs, 'pieces'), { kind: 'media', docId: 'd1', open: true, x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }))
await deny('a plane holding a docId', () => addDoc(sub(alice.fs, 'pieces'), { kind: 'plane', docId: 'd1', x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }))

// Media (D-515): a link is a document of its own kind; one document on the canvas is a `media` piece (`document` its old
// name, taken until the move).
const linkOf = (who, extra = {}) => ({ kind: 'link', title: 'Stripe', excerpt: 'Payments', origin: 'link', uid: who.uid, name: 'x', shared: true, size: 0, url: 'https://stripe.com/', siteName: 'Stripe', lookedAt: 1, frameable: false, createdAt: 1, updatedAt: 1, ...extra })
const { url: _u, ...noUrl } = linkOf(bob)
await allow('member adds a link', () => setDoc(docDoc(bob.fs, 'l1'), linkOf(bob)))
await allow('a link with its preview picture', () => setDoc(docDoc(bob.fs, 'l2'), linkOf(bob, { thumbPath: `workspaces/${wid}/documents/l2/preview.jpg` })))
await deny('a link without its address', () => setDoc(docDoc(bob.fs, 'l3'), noUrl))
await deny('a link to something not on the web', () => setDoc(docDoc(bob.fs, 'l3'), linkOf(bob, { url: 'javascript:alert(1)' })))
await deny('a link holding a file', () => setDoc(docDoc(bob.fs, 'l3'), linkOf(bob, { contentType: 'image/png', path: `workspaces/${wid}/documents/l3/a.png` })))
await deny('a link said to be an upload', () => setDoc(docDoc(bob.fs, 'l3'), linkOf(bob, { origin: 'upload' })))
await deny('a .md with a site name', () => saveDoc(bob, 'd20', { siteName: 'Stripe' }))
await deny('an address on a .md', () => saveDoc(bob, 'd20', { url: 'https://stripe.com/' }))
await allow('its author reads a link again', () => updateDoc(docDoc(bob.fs, 'l1'), { title: 'Stripe | Payments', excerpt: 'New words', siteName: 'Stripe Inc', lookedAt: 2, frameable: true, updatedAt: 2 }))
await allow('a video read again: its length and shape too (D-519)', () => updateDoc(docDoc(bob.fs, 'l1'), { duration: 62, width: 1280, height: 720, lookedAt: 3, updatedAt: 3 }))
await deny('a length that is no number', () => updateDoc(docDoc(bob.fs, 'l1'), { duration: '1:02', updatedAt: 3 }))
await deny('another member reads a link again', () => updateDoc(docDoc(alice.fs, 'l1'), { excerpt: 'Theirs', lookedAt: 3, updatedAt: 3 }))
// A link's pictures over time (D-526): the server's to take, put and delete; read by whoever reads the link.
{
  const at = (id, sid, ext = 'webp') => `workspaces/${wid}/documents/${id}/shot-${sid}.${ext}`
  const shotOf = (who, id, extra = {}) => ({ at: 1, uid: who.uid, name: 'x', by: 'site', path: at(id, 's1'), thumb: at(id, 's1-thumb'), width: 1440, height: 8000, ...extra })
  const newest = (id, extra = {}) => ({ id: 's1', at: 1, path: at(id, 's1'), thumb: at(id, 's1-thumb'), width: 1440, height: 8000, ...extra })
  const shotDoc = (fs, id, sid) => doc(docDoc(fs, id), 'shots', sid)
  const wordsDoc = (fs, id, sid) => doc(shotDoc(fs, id, sid), 'words', 'body')
  await allow('a link brought in with its newest picture', () => setDoc(docDoc(bob.fs, 'ls'), linkOf(bob, { shot: newest('ls', { covered: true }) })))
  await allow('its author writes a picture as they bring it in', () => setDoc(shotDoc(bob.fs, 'ls', 's1'), shotOf(bob, 'ls')))
  await allow('and its words', () => setDoc(wordsDoc(bob.fs, 'ls', 's1'), { text: '€25 a month' }))
  await deny('words past 20 000 characters', () => setDoc(wordsDoc(bob.fs, 'ls', 's2'), { text: 'x'.repeat(20001) }))
  await deny("another member writes a picture of someone's link", () => setDoc(shotDoc(alice.fs, 'ls', 's2'), shotOf(alice, 'ls')))
  await deny('a picture in another name', () => setDoc(shotDoc(bob.fs, 'ls', 's2'), shotOf(alice, 'ls')))
  await deny("a picture naming another document's file", () => setDoc(shotDoc(bob.fs, 'ls', 's2'), shotOf(bob, 'ls', { path: at('l1', 's1') })))
  await deny('a picture naming a file that is no picture of a site', () => setDoc(shotDoc(bob.fs, 'ls', 's2'), shotOf(bob, 'ls', { path: `workspaces/${wid}/documents/ls/a.webp` })))
  await deny('a picture with more in it', () => setDoc(shotDoc(bob.fs, 'ls', 's2'), shotOf(bob, 'ls', { words: 'x' })))
  await deny('a picture taller than is kept', () => setDoc(shotDoc(bob.fs, 'ls', 's2'), shotOf(bob, 'ls', { height: 8001 })))
  await deny('its author changes a picture', () => updateDoc(shotDoc(bob.fs, 'ls', 's1'), { at: 2 }))
  await deny('its author deletes a picture by hand', () => deleteDoc(shotDoc(bob.fs, 'ls', 's1')))
  await deny("its author changes a link's newest picture", () => updateDoc(docDoc(bob.fs, 'ls'), { shot: newest('ls', { at: 2 }), updatedAt: 2 }))
  await deny("its author changes it as they read the link again", () => updateDoc(docDoc(bob.fs, 'ls'), { title: 'x', lookedAt: 2, shot: newest('ls', { at: 2 }), updatedAt: 2 }))
  await allow('a viewer reads a shared link’s pictures', () => getDocs(collection(docDoc(dave.fs, 'ls'), 'shots')))
  await allow('and their words', () => getDoc(wordsDoc(dave.fs, 'ls', 's1')))
  await allow('its author takes the link back', () => updateDoc(docDoc(bob.fs, 'ls'), { shared: false, updatedAt: 3 }))
  await deny('another member reads a private link’s pictures', () => getDocs(collection(docDoc(alice.fs, 'ls'), 'shots')))
  await deny('or their words', () => getDoc(wordsDoc(alice.fs, 'ls', 's1')))
  await allow('its author still does', () => getDocs(collection(docDoc(bob.fs, 'ls'), 'shots')))
  await deny('a newest picture on an image', () => setDoc(docDoc(bob.fs, 'li'), { kind: 'image', title: 'a', origin: 'upload', uid: bob.uid, name: 'x', shared: true, contentType: 'image/png', size: 1, shot: newest('li'), createdAt: 1, updatedAt: 1 }))
  await deny('a newest picture with no file', () => setDoc(docDoc(bob.fs, 'lt'), linkOf(bob, { shot: { id: 's1', at: 1, width: 1, height: 1 } })))
  await allow('gone again', () => deleteDoc(docDoc(bob.fs, 'ls')))
}
await deny("its author changes a link's address", () => updateDoc(docDoc(bob.fs, 'l1'), { url: 'https://example.org/', updatedAt: 3 }))
await allow('editor puts a media piece on the canvas', () => addDoc(sub(alice.fs, 'pieces'), { kind: 'media', docId: 'l1', x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }))
await allow('a media piece opened onto the canvas', () => addDoc(sub(alice.fs, 'pieces'), { kind: 'media', docId: 'l1', open: true, x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }))
{
  const PART = { kind: 'media', docId: 'l1', x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }
  const put = (more) => () => addDoc(sub(alice.fs, 'pieces'), { ...PART, ...more })
  await allow('a media piece showing a part of its picture', put({ crop: { x: 0.2, y: 0, w: 0.8, h: 0.5 } }))
  await allow('a media piece showing a part of its recording', put({ clip: { start: 12.5, end: 40 } }))
  await deny('a part running out of the picture', put({ crop: { x: 0.5, y: 0, w: 0.8, h: 0.5 } }))
  await deny('a part with nothing in it', put({ crop: { x: 0.5, y: 0, w: 0, h: 0.5 } }))
  await deny('a part with a field more', put({ crop: { x: 0, y: 0, w: 0.8, h: 0.5, by: 'me' } }))
  await deny('a clip that ends before it starts', put({ clip: { start: 40, end: 12 } }))
  await deny('a clip in words', put({ clip: { start: '0', end: '10' } }))
  await deny('a plane showing a part', () => addDoc(sub(alice.fs, 'pieces'), { kind: 'plane', x: 0, y: 0, w: 1, h: 1, crop: { x: 0, y: 0, w: 0.5, h: 0.5 }, createdAt: 1, updatedAt: 1 }))
}
await deny('a media piece without its document', () => addDoc(sub(alice.fs, 'pieces'), { kind: 'media', x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }))
await deny('viewer puts a media piece on the canvas', () => addDoc(sub(dave.fs, 'pieces'), { kind: 'media', docId: 'l1', x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }))
await allow('a documents list showing only links', () => addDoc(sub(alice.fs, 'pieces'), { kind: 'documents', documents: { view: 'table', kinds: ['link'] }, x: 0, y: 0, w: 1, h: 1, createdAt: 1, updatedAt: 1 }))

// Writing a .md in the app (D-373): its author, or any owner or editor once it's shared; the text and its counts only.
const writeText = (who, id, text, counts = { size: text.length, words: 3, excerpt: text.slice(0, 20), updatedAt: 3 }) => {
  const w = writeBatch(who.fs)
  w.update(docDoc(who.fs, id), counts)
  w.set(docBody(who.fs, id), { text })
  return w.commit()
}
await allow('author writes their shared document', () => writeText(bob, 'd1', 'Owner interviews, six of them'))
await allow('owner writes a shared document', () => writeText(alice, 'd1', 'Owner interviews, seven'))
await allow('viewer writes their own private document', () => writeText(dave, 'd2', 'My own notes here'))
await deny("viewer writes someone's shared document", () => writeText(dave, 'd1', 'mine now'))
await deny("editor writes someone's private document", () => writeText(alice, 'd2', 'not yours'))
await deny('editor renames a shared document while writing it', () => writeText(alice, 'd1', 'x', { title: 'Mine', updatedAt: 4 }))
await deny("editor changes a shared document's author", () => writeText(alice, 'd1', 'x', { uid: alice.uid, updatedAt: 4 }))
await deny('a written text with another field', () => setDoc(docBody(alice.fs, 'd1'), { text: 'x', answer: 'y' }))
await allow('author writes the text alone', () => setDoc(docBody(bob.fs, 'd1'), { text: 'Only the text' }))
await deny('outsider writes a shared document', () => setDoc(docBody(carol.fs, 'd1'), { text: 'x' }))

// Writing together (D-374) in RTDB since D-426: packets (`live/{wid}/{id}/edits`) and what's folded (`…/state`), sent and
// folded by who may write the .md (D-373's mayWrite), read by who reads it. RTDB's rules read a copy of the roles and the
// documents' author, sharing and kind that functions keep (`access/`, `docAccess/`); here it's seeded by hand.
const ROLES = { [alice.uid]: 'owner', [bob.uid]: 'editor', [dave.uid]: 'viewer' }
const md = (who, shared) => ({ uid: who.uid, shared, kind: 'markdown' })
await rtSeed(`access/${wid}`, ROLES)
await rtSeed(`docAccess/${wid}`, { d1: md(bob, true), d2: md(dave, false), d13: md(alice, true), 'agent-notes': md(bob, true), r1: { uid: bob.uid, shared: true, kind: 'report' } })
const live = (who, id, part = '') => ref(who.rt, `live/${wid}/${id}${part}`)
const edit = (who, id, eid) => live(who, id, `/edits/${eid}`)
const liveState = (who, id) => live(who, id, '/state')
const b64 = (n) => Buffer.alloc(n, 7).toString('base64')
const packet = (who, extra = {}) => ({ u: b64(40), by: who.uid, at: serverTimestamp(), ...extra })
const folded = (v, extra = {}) => ({ s: b64(200), v, at: serverTimestamp(), ...extra })
await allow('author sends a packet to their shared document', () => rtSet(edit(bob, 'd1', 'e1'), packet(bob)))
await allow('owner sends a packet to a shared document', () => rtSet(edit(alice, 'd1', 'e2'), packet(alice)))
await allow('viewer sends a packet to their own private document', () => rtSet(edit(dave, 'd2', 'e1'), packet(dave)))
await deny("viewer sends a packet to someone's shared document", () => rtSet(edit(dave, 'd1', 'e3'), packet(dave)))
await deny("owner sends a packet to someone's private document", () => rtSet(edit(alice, 'd2', 'e2'), packet(alice)))
await deny('outsider sends a packet', () => rtSet(edit(carol, 'd1', 'e4'), packet(carol)))
await deny("a packet in someone else's name", () => rtSet(edit(alice, 'd1', 'e5'), packet(alice, { by: bob.uid })))
// base64 counts in steps of 3 bytes: the next step past 64 KB.
await deny('a packet over 64 KB', () => rtSet(edit(bob, 'd1', 'e6'), packet(bob, { u: b64(65539) })))
await allow('a packet of exactly 64 KB', () => rtSet(edit(bob, 'd1', 'e7'), packet(bob, { u: b64(65536) })))
await deny('a packet as a number', () => rtSet(edit(bob, 'd1', 'e8'), packet(bob, { u: 5 })))
await deny('a packet with another field', () => rtSet(edit(bob, 'd1', 'e9'), packet(bob, { text: 'x' })))
await deny('a packet without its sender', () => rtSet(edit(bob, 'd1', 'e10'), { u: b64(4), at: serverTimestamp() }))
await deny('a packet dated by the client', () => rtSet(edit(bob, 'd1', 'e11'), packet(bob, { at: Date.now() - 1000 })))
await deny('a packet changed after it was sent', () => rtSet(edit(bob, 'd1', 'e1'), packet(bob, { u: b64(3) })))
await deny('a packet to the agent notes (their own rule)', () => rtSet(edit(bob, 'agent-notes', 'e1'), packet(bob)))
await deny('a packet to a report (not a .md)', () => rtSet(edit(bob, 'r1', 'e1'), packet(bob)))
await deny('a packet to a document with no copy yet', () => rtSet(edit(bob, 'unknown', 'e1'), packet(bob)))
await allow("viewer reads a shared document's packets", () => rtGet(live(dave, 'd1', '/edits')))
await deny("outsider reads a shared document's packets", () => rtGet(live(carol, 'd1', '/edits')))
await deny("another member reads a private document's packets", () => rtGet(live(alice, 'd2', '/edits')))
await allow('a state read before it exists', () => rtGet(liveState(dave, 'd1')))
await deny('outsider reads a state', () => rtGet(liveState(carol, 'd1')))
await deny('a state seeded at a later count', () => rtSet(liveState(bob, 'd1'), folded(1)))
await deny('a state over 900 KB', () => rtSet(liveState(bob, 'd1'), folded(0, { s: b64(921603) })))
await deny('viewer seeds a shared document', () => rtSet(liveState(dave, 'd1'), folded(0)))
await allow('editor seeds the state in a transaction', () => rtTransaction(liveState(bob, 'd1'), (now) => (now ? undefined : folded(0))))
await deny('a second seed over the state (it would double the text)', () => rtSet(liveState(alice, 'd1'), folded(0)))
await allow('owner folds the packets, one count on', () => rtTransaction(liveState(alice, 'd1'), (now) => folded((now?.v ?? 0) + 1, { s: b64(300) })))
await deny("a state's count going back", () => rtSet(liveState(bob, 'd1'), folded(0, { s: b64(300) })))
await deny("a state's count kept (an overwrite, not a fold)", () => rtSet(liveState(bob, 'd1'), folded(1, { s: b64(300) })))
await deny('viewer folds a shared document', () => rtSet(liveState(dave, 'd1'), folded(2)))
await allow("viewer reads a shared document's state", () => rtGet(liveState(dave, 'd1')))
await deny('a writer deletes the state (a function does, with the document)', () => rtRemove(liveState(alice, 'd1')))
await deny('viewer deletes packets', () => rtRemove(edit(dave, 'd1', 'e1')))
await allow('editor deletes folded packets (a compaction)', () => rtRemove(edit(alice, 'd1', 'e1')))
await allow('a compaction deletes 400 packets in one update', async () => {
  for (let k = 0; k < 2; k++) await rtUpdate(live(bob, 'd1', '/edits'), Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`m${k}_${i}`, packet(bob, { u: b64(4) })])))
  await rtUpdate(live(alice, 'd1', '/edits'), Object.fromEntries(Array.from({ length: 400 }, (_, i) => [`m${Math.floor(i / 200)}_${i % 200}`, null])))
})
await allow("editor folds into the owner's shared document", () => rtSet(liveState(bob, 'd13'), folded(0)))
await rtSeed(`access/${wid}/${bob.uid}`, null)
await deny('a packet from someone no longer in the copy of the roles', () => rtSet(edit(bob, 'd1', 'e12'), packet(bob)))
await rtSeed(`access/${wid}/${bob.uid}`, 'editor')
// The copy itself: only functions write it; each person reads only their own role.
await deny('a member writes their own role into the copy', () => rtSet(ref(dave.rt, `access/${wid}/${dave.uid}`), 'owner'))
await deny("a member writes a document's copy", () => rtSet(ref(dave.rt, `docAccess/${wid}/d1`), md(dave, true)))
await allow('a member reads their own role in the copy', () => rtGet(ref(dave.rt, `access/${wid}/${dave.uid}`)))
await deny("a member reads someone else's role in the copy", () => rtGet(ref(dave.rt, `access/${wid}/${alice.uid}`)))
await allow("a member reads a document's copy", () => rtGet(ref(dave.rt, `docAccess/${wid}/d1`)))
await deny("an outsider reads a document's copy", () => rtGet(ref(carol.rt, `docAccess/${wid}/d1`)))

// The agent notes (S16): one shared markdown document per workspace (`agent-notes`); members read, editors write.
const notesSummary = (who, extra = {}) => ({ kind: 'markdown', role: 'agent-notes', title: 'Agent notes', excerpt: 'We only sell in Berlin', origin: 'assistant', uid: who.uid, name: 'x', shared: true, contentType: 'text/markdown', size: 30, words: 6, createdAt: 1, updatedAt: 1, ...extra })
const saveNotes = (who, extra, text = '# Agent notes\n\n- We only sell in Berlin.', id = 'agent-notes') => {
  const w = writeBatch(who.fs)
  w.set(docDoc(who.fs, id), notesSummary(who, extra))
  w.set(docBody(who.fs, id), { text })
  return w.commit()
}
await deny('viewer squats the notes\' id with a private document', () => saveDoc(dave, 'agent-notes'))
await deny('editor squats the notes\' id with a shared plain document', () => saveDoc(bob, 'agent-notes', { shared: true }))
await deny('viewer starts the agent notes', () => saveNotes(dave))
await deny('agent notes under another id', () => saveNotes(bob, {}, undefined, 'notes2'))
await deny('agent notes kept private', () => saveNotes(bob, { shared: false }))
await deny('agent notes over 8000 characters', () => saveNotes(bob, {}, 'x'.repeat(8001)))
await deny('viewer puts the agent notes back in an editor\'s name', () => saveNotes(dave, { uid: bob.uid }))
await allow('editor starts the agent notes', () => saveNotes(bob))
await allow('viewer reads the agent notes and their text', async () => { await getDoc(docDoc(dave.fs, 'agent-notes')); await getDoc(docBody(dave.fs, 'agent-notes')) })
await deny('outsider reads the agent notes', () => getDoc(docBody(carol.fs, 'agent-notes')))
await allow('owner (not their author) edits the agent notes', () => {
  const w = writeBatch(alice.fs)
  w.set(docDoc(alice.fs, 'agent-notes'), notesSummary(bob, { size: 50, words: 9, excerpt: 'We only sell in Berlin. Never B2B.', updatedAt: 2 }))
  w.set(docBody(alice.fs, 'agent-notes'), { text: '# Agent notes\n\n- We only sell in Berlin.\n- Never B2B.' })
  return w.commit()
})
await deny('viewer edits the agent notes', () => updateDoc(docBody(dave.fs, 'agent-notes'), { text: 'mine now' }))
await deny('editor changes who started the agent notes', () => updateDoc(docDoc(alice.fs, 'agent-notes'), { uid: alice.uid }))
await deny('editor unshares the agent notes', () => updateDoc(docDoc(bob.fs, 'agent-notes'), { shared: false }))
await deny('agent notes\' body with another field', () => setDoc(docBody(bob.fs, 'agent-notes'), { text: 'x', secret: 'k' }))
await deny("a private document's body rewritten by someone else (D-373: its author, or anyone who edits once it's shared)", () => setDoc(docBody(alice.fs, 'd2'), { text: 'changed' }))
await deny('a document takes the notes\' role', () => updateDoc(docDoc(bob.fs, 'd1'), { role: 'agent-notes' }))
await deny('viewer deletes the agent notes', () => { const w = writeBatch(dave.fs); w.delete(docBody(dave.fs, 'agent-notes')); w.delete(docDoc(dave.fs, 'agent-notes')); return w.commit() })
await allow('editor\'s undo takes the agent notes away', () => { const w = writeBatch(bob.fs); w.delete(docBody(bob.fs, 'agent-notes')); w.delete(docDoc(bob.fs, 'agent-notes')); return w.commit() })
await allow('owner\'s undo puts back notes an editor started (uid stays theirs)', () => saveNotes(alice, { uid: bob.uid }))
await allow('editor\'s redo brings them back', () => saveNotes(bob))

// The agent's saved chats (S16): private to their writer unless shared; only the writer changes them; viewers keep
// their own; never another's.
const chatDoc = (fs, id) => doc(fs, 'workspaces', wid, 'agentChats', id)
const chatBody = (fs, id) => doc(fs, 'workspaces', wid, 'agentChats', id, 'content', 'body')
const chatsCol = (fs) => collection(fs, 'workspaces', wid, 'agentChats')
const chatOf = (who, extra = {}) => ({ uid: who.uid, title: 'which problems have no evidence?', createdAt: 1, updatedAt: 1, shared: false, model: 'gpt-5.6-terra', turns: 1, ...extra })
const bodyOfChat = (extra = {}) => ({ turns: [{ role: 'user', text: 'which problems have no evidence?', at: 1 }, { role: 'agent', text: 'Two: c3 and c7.', at: 2, steps: [{ label: 'listing problems…', ms: 12 }] }], ids: { v: 1, next: { c: 8 }, ids: { c3: 'abc' } }, ...extra })
const saveChat = (who, id, extra, b = bodyOfChat()) => {
  const w = writeBatch(who.fs)
  w.set(chatDoc(who.fs, id), chatOf(who, extra))
  w.set(chatBody(who.fs, id), b)
  return w.commit()
}
await allow('editor saves their chat', () => saveChat(bob, 'ch1'))
await allow('editor reads their own chat and its turns', async () => { await getDoc(chatDoc(bob.fs, 'ch1')); await getDoc(chatBody(bob.fs, 'ch1')) })
await allow('editor saves the chat again after a turn', () => saveChat(bob, 'ch1', { updatedAt: 5, turns: 2 }))
await allow('editor renames their chat', () => updateDoc(chatDoc(bob.fs, 'ch1'), { title: 'Evidence gaps', updatedAt: 6 }))
await deny('owner reads someone\'s unshared chat', () => getDoc(chatDoc(alice.fs, 'ch1')))
await deny('owner reads someone\'s unshared chat\'s turns', () => getDoc(chatBody(alice.fs, 'ch1')))
await deny('member lists every chat', () => getDocs(chatsCol(alice.fs)))
await allow('member lists their own chats', () => getDocs(query(chatsCol(bob.fs), where('uid', '==', bob.uid))))
await allow('member lists the shared chats', () => getDocs(query(chatsCol(alice.fs), where('shared', '==', true))))
await deny('owner saves a chat in someone else\'s name', () => saveChat(alice, 'ch2', { uid: bob.uid }))
await deny('owner overwrites someone\'s chat', () => saveChat(alice, 'ch1'))
await deny('owner writes into someone\'s chat\'s turns', () => setDoc(chatBody(alice.fs, 'ch1'), bodyOfChat()))
await deny('member shares someone else\'s chat', () => updateDoc(chatDoc(alice.fs, 'ch1'), { shared: true }))
await allow('writer shares their chat', () => updateDoc(chatDoc(bob.fs, 'ch1'), { shared: true }))
await allow('member reads a shared chat and its turns', async () => { await getDoc(chatDoc(alice.fs, 'ch1')); await getDoc(chatBody(alice.fs, 'ch1')) })
await allow('viewer reads a shared chat', () => getDoc(chatBody(dave.fs, 'ch1')))
await deny('member changes a shared chat', () => updateDoc(chatDoc(alice.fs, 'ch1'), { title: 'mine' }))
await deny('member writes a shared chat\'s turns', () => setDoc(chatBody(alice.fs, 'ch1'), bodyOfChat()))
await deny('editor deletes someone\'s shared chat', () => deleteDoc(chatDoc(dave.fs, 'ch1')))
await deny('outsider reads a shared chat', () => getDoc(chatDoc(carol.fs, 'ch1')))
await deny('writer hands their chat to someone else', () => updateDoc(chatDoc(bob.fs, 'ch1'), { uid: alice.uid }))
await allow('a chat with the cards it was about, what came of it and what it tells', () => saveChat(bob, 'ch1', { shared: true, about: ['abc', 'def'], made: '3 changes on 01 Lunch', told: 'It is done.' }))
await allow('its writer has read what it told', () => updateDoc(chatDoc(bob.fs, 'ch1'), { told: deleteField() }))
await deny('a chat about more than 40 cards', () => saveChat(bob, 'ch5', { about: Array.from({ length: 41 }, (_, i) => `c${i}`) }))
await deny('a chat about words, not a list', () => saveChat(bob, 'ch5', { about: 'abc' }))
await deny('a chat telling more than 240 characters', () => saveChat(bob, 'ch5', { told: 'x'.repeat(241) }))
await deny('a chat that made more than 160 characters', () => saveChat(bob, 'ch5', { made: 'x'.repeat(161) }))
await deny('someone else reads away what a shared chat told', () => updateDoc(chatDoc(alice.fs, 'ch1'), { told: deleteField() }))
await allow('viewer saves their own chat', () => saveChat(dave, 'ch3'))
await deny('another member reads the viewer\'s chat', () => getDoc(chatBody(bob.fs, 'ch3')))
await deny('outsider saves a chat', () => saveChat(carol, 'ch4'))
await deny('a chat with an unknown field (a key)', () => saveChat(bob, 'ch5', { apiKey: 'sk-…' }))
await deny('a chat\'s turns with an unknown field (tool results)', () => saveChat(bob, 'ch6', {}, bodyOfChat({ results: ['<workspace_content>…'] })))
await deny('a chat titled over 120 characters', () => saveChat(bob, 'ch7', { title: 'x'.repeat(121) }))
await deny('a chat of over 200 turns', () => saveChat(bob, 'ch8', {}, bodyOfChat({ turns: Array.from({ length: 201 }, (_, i) => ({ role: 'user', text: `q${i}`, at: i })) })))
await deny('a chat without its model', () => { const c = chatOf(bob); delete c.model; return setDoc(chatDoc(bob.fs, 'ch9'), c) })
// A chat's big job (D-328): its plan as state, saved with the turns; closed keys, a closed set of states, bounded.
const jobOf = (extra = {}) => ({ title: 'Organise Pazar', steps: [{ n: 1, title: 'Read the plane', state: 'done' }, { n: 2, title: 'Split the rivals off', state: 'todo' }], status: 'paused', paused: 'the budget is used up', tokens: 120000, budget: 2000000, settledAt: 1, ...extra })
await allow('a chat saved with its job', () => saveChat(bob, 'ch11', {}, bodyOfChat({ job: jobOf() })))
await allow('a job stopping after its step, waiting for go, done', async () => {
  await saveChat(bob, 'ch12', {}, bodyOfChat({ job: jobOf({ status: 'running', stopAfter: true, settledAt: -1 }) }))
  await saveChat(bob, 'ch12', {}, bodyOfChat({ job: jobOf({ status: 'planned', settledAt: 0 }) }))
  const { paused, ...done } = jobOf({ status: 'done' })
  await saveChat(bob, 'ch12', {}, bodyOfChat({ job: done }))
})
await deny('a job with a field of its own (a key)', () => saveChat(bob, 'ch13', {}, bodyOfChat({ job: jobOf({ apiKey: 'sk-…' }) })))
await deny('a job in a state that isn\'t one', () => saveChat(bob, 'ch13', {}, bodyOfChat({ job: jobOf({ status: 'hacked' }) })))
await deny('a job of 13 steps', () => saveChat(bob, 'ch13', {}, bodyOfChat({ job: jobOf({ steps: Array.from({ length: 13 }, (_, i) => ({ n: i + 1, title: `s${i}`, state: 'todo' })) }) })))
await deny('a job of one step', () => saveChat(bob, 'ch13', {}, bodyOfChat({ job: jobOf({ steps: [{ n: 1, title: 'a', state: 'todo' }] }) })))
await deny('a job without its budget', () => { const { budget, ...j } = jobOf(); return saveChat(bob, 'ch13', {}, bodyOfChat({ job: j })) })
await deny('a job whose title runs past 120', () => saveChat(bob, 'ch13', {}, bodyOfChat({ job: jobOf({ title: 'x'.repeat(121) }) })))
await deny('a job with a negative token count', () => saveChat(bob, 'ch13', {}, bodyOfChat({ job: jobOf({ tokens: -1 }) })))
await deny('someone writes a job into another\'s chat', () => setDoc(chatBody(alice.fs, 'ch11'), bodyOfChat({ job: jobOf() })))
await allow('viewer saves another chat of theirs', () => saveChat(dave, 'ch10'))
await deny('owner deletes someone\'s private chat', () => { const w = writeBatch(alice.fs); w.delete(chatBody(alice.fs, 'ch10')); w.delete(chatDoc(alice.fs, 'ch10')); return w.commit() })
await allow('owner deletes a shared chat with its turns (deleting the workspace)', () => { const w = writeBatch(alice.fs); w.delete(chatBody(alice.fs, 'ch1')); w.delete(chatDoc(alice.fs, 'ch1')); return w.commit() })
await allow('writer deletes their chat with its turns', () => { const w = writeBatch(dave.fs); w.delete(chatBody(dave.fs, 'ch3')); w.delete(chatDoc(dave.fs, 'ch3')); return w.commit() })

// The change log (S16): who changed what, when; no text; append-only.
const changes = (fs) => collection(fs, 'workspaces', wid, 'changes')
const change = (who, extra = {}) => ({ by: who.uid, at: Date.now(), kinds: ['customers', 'edges'], ids: 'abc123,def_456,p1_f1', op: 'create_card,link', actor: 'agent', ...extra })
let changeId
await allow('editor logs a change', async () => { changeId = (await addDoc(changes(bob.fs), change(bob))).id })
await allow('a UI write logged without an op', () => { const { op: _o, ...c } = change(alice, { actor: 'person' }); return addDoc(changes(alice.fs), c) })
await allow('a folder made, renamed or moved is logged (REFACTOR-PLAN D3)', () => addDoc(changes(bob.fs), change(bob, { kinds: ['folders', 'documents'] })))
await allow("a moved workspace's cards, list rows and own types are logged (D-499 phase 2, D-502)", () => addDoc(changes(bob.fs), change(bob, { kinds: ['cards', 'items', 'cardTypes'] })))
await allow('a bundle installed is logged (D-538)', () => addDoc(changes(bob.fs), change(bob, { kinds: ['bundles', 'cardTypes'] })))
await allow('viewer reads the change log', () => getDocs(changes(dave.fs)))
await deny('outsider reads the change log', () => getDocs(changes(carol.fs)))
await deny('viewer logs a change', () => addDoc(changes(dave.fs), change(dave)))
await deny('a change logged as someone else', () => addDoc(changes(bob.fs), change(alice)))
await deny('a change with text in its ids', () => addDoc(changes(bob.fs), change(bob, { ids: 'We only sell in Berlin' })))
await deny('a change with words as its op', () => addDoc(changes(bob.fs), change(bob, { op: 'renamed to Secret plan' })))
await deny('a change with an unknown kind', () => addDoc(changes(bob.fs), change(bob, { kinds: ['threads'] })))
await deny('a change with a text field', () => addDoc(changes(bob.fs), change(bob, { title: 'Founders can\'t price' })))
await deny('a change with ids as a list', () => addDoc(changes(bob.fs), change(bob, { ids: ['abc'] })))
await deny('a change of over 100 ids', () => addDoc(changes(bob.fs), change(bob, { ids: Array.from({ length: 101 }, (_, i) => `id${i}`).join(',') })))
await deny('a change dated long ago', () => addDoc(changes(bob.fs), change(bob, { at: Date.now() - 3600_000 })))
await deny('a change in the future', () => addDoc(changes(bob.fs), change(bob, { at: Date.now() + 3600_000 })))
await deny('a change rewritten', () => updateDoc(doc(changes(bob.fs), changeId), { at: 1 }))
await deny('editor deletes a change', () => deleteDoc(doc(changes(bob.fs), changeId)))
await allow('owner clears a change', () => deleteDoc(doc(changes(alice.fs), changeId)))

// Comment threads (D-159): any member, viewers too, as themselves.
const thr = (fs, id) => doc(fs, 'workspaces', wid, 'threads', id)
const msg = (fs, tid, id) => doc(fs, 'workspaces', wid, 'threads', tid, 'messages', id)
const threadOf = (who, extra = {}) => Object.fromEntries(Object.entries({ on: 'card', targetId: 'c1', planeId: 'p1', x: 1, y: 2, uid: who.uid, name: 'x', count: 1, lastAt: 1, createdAt: 1, updatedAt: 1, ...extra }).filter(([, v]) => v !== undefined))
const start = (who, id, extra) => {
  const b = writeBatch(who.fs)
  b.set(thr(who.fs, id), threadOf(who, extra))
  b.set(msg(who.fs, id, 'm1'), { uid: who.uid, name: 'x', text: 'Is ten minutes real?', createdAt: 1 })
  return b.commit()
}
await allow('viewer starts a thread', () => start(dave, 't1'))
await deny('a thread on a spot (1.0, D-248)', () => start(bob, 't2', { on: 'spot', targetId: undefined }))
await deny('a thread in no space (1.0, D-248)', () => start(bob, 't2s', { planeId: undefined }))
await allow('a thread on a plane (D-193)', () => start(bob, 't2p', { on: 'plane', targetId: 'p1', planeId: 'canvas' }))
await allow('a thread on a kanban task (D-260)', () => start(bob, 't2t', { on: 'task', targetId: 'tk1', planeId: 'kb1' }))
await allow('a channel (D-416)', () => start(dave, 't2c', { on: 'channel', targetId: 'general', planeId: 'talk', x: 0, y: 0 }))
await allow('a channel with words joined by -', () => start(bob, 't2c2', { on: 'channel', targetId: 'pilot-week-1', planeId: 'talk', x: 0, y: 0 }))
await deny('a channel named with spaces', () => start(bob, 't2c3', { on: 'channel', targetId: 'Pilot week', planeId: 'talk', x: 0, y: 0 }))
await deny('a channel with too long a name', () => start(bob, 't2c4', { on: 'channel', targetId: 'x'.repeat(41), planeId: 'talk', x: 0, y: 0 }))
await deny('a thread on a plane without its id', () => start(bob, 't2q', { on: 'plane', targetId: undefined }))
await deny('a thread for someone else', () => setDoc(thr(bob.fs, 't3'), threadOf(dave)))
await deny('a thread on a card without its id', () => setDoc(thr(bob.fs, 't4'), { ...threadOf(bob), targetId: undefined }))
// Pins (D-521): on a spot of a shared picture, or a moment of a shared recording.
{
  const item = (id, extra) => setDoc(docDoc(bob.fs, id), docOf(bob, { path: `workspaces/${wid}/documents/${id}/f`, shared: true, ...extra }))
  await item('pin-img', { kind: 'image', contentType: 'image/png' })
  await item('pin-own', { kind: 'image', contentType: 'image/png', shared: false })
  await item('pin-rec', { kind: 'audio', contentType: 'audio/mp4' })
  await item('pin-pdf', { kind: 'pdf', contentType: 'application/pdf' })
  const pin = (who, id, targetId, at, extra = {}) => start(who, id, { on: 'media', targetId, planeId: 'canvas', x: 0, y: 0, pin: at, ...extra })
  await allow('a viewer pins a spot on a shared picture', () => pin(dave, 'pn1', 'pin-img', { x: 0.25, y: 1 }))
  await allow('a pin on a moment of a recording', () => pin(bob, 'pn2', 'pin-rec', { t: 84.5 }))
  await deny('a pin on a picture only its author sees', () => pin(bob, 'pn3', 'pin-own', { x: 0.5, y: 0.5 }))
  await deny('a pin on nothing', () => pin(bob, 'pn4', 'nope', { x: 0.5, y: 0.5 }))
  await deny('a pin on a PDF', () => pin(bob, 'pn5', 'pin-pdf', { x: 0.5, y: 0.5 }))
  await deny('a pin outside the picture', () => pin(bob, 'pn6', 'pin-img', { x: 1.2, y: 0.5 }))
  await deny('a pin half said', () => pin(bob, 'pn7', 'pin-img', { x: 0.5 }))
  await deny('a moment on a picture', () => pin(bob, 'pn8', 'pin-img', { t: 3 }))
  await deny('a spot on a recording', () => pin(bob, 'pn9', 'pin-rec', { x: 0.5, y: 0.5 }))
  // On a link (D-526): one of its pictures, kept with the pin.
  await setDoc(docDoc(bob.fs, 'pin-link'), linkOf(bob))
  const file = (n) => `workspaces/${wid}/documents/pin-link/shot-${n}.webp`
  await setDoc(doc(docDoc(bob.fs, 'pin-link'), 'shots', 's1'), { at: 1, uid: bob.uid, name: 'b', by: 'site', path: file('s1'), thumb: file('s1-thumb'), width: 1440, height: 900 })
  await allow('a viewer pins a spot on a picture of a site', () => pin(dave, 'pn14', 'pin-link', { x: 0.5, y: 0.5, shot: 's1' }))
  await deny('a spot on a link with no picture named', () => pin(bob, 'pn15', 'pin-link', { x: 0.5, y: 0.5 }))
  await deny('a spot on a picture that isn’t there', () => pin(bob, 'pn16', 'pin-link', { x: 0.5, y: 0.5, shot: 's2' }))
  await deny('a picture named on an image', () => pin(bob, 'pn17', 'pin-img', { x: 0.5, y: 0.5, shot: 's1' }))
  await deny('a moment before the start', () => pin(bob, 'pn10', 'pin-rec', { t: -1 }))
  await deny('a pin with more on it', () => pin(bob, 'pn11', 'pin-img', { x: 0.5, y: 0.5, w: 1 }))
  await deny('a conversation on media with no pin', () => pin(bob, 'pn12', 'pin-img', undefined))
  await deny('a pin on a card', () => start(bob, 'pn13', { pin: { x: 0.5, y: 0.5 } }))
  await deny('a pin moved', () => updateDoc(thr(dave.fs, 'pn1'), { pin: { x: 0.5, y: 0.5 } }))
  await allow('its author takes the picture back', () => updateDoc(docDoc(bob.fs, 'pin-img'), { shared: false, updatedAt: 9 }))
  await allow('and the pin is still resolved', () => updateDoc(thr(dave.fs, 'pn1'), { resolved: true, resolvedBy: dave.uid, updatedAt: 9 }))
}
await deny('a non-member reads threads', () => getDocs(collection(carol.fs, 'workspaces', wid, 'threads')))
await allow('editor answers', () => {
  const b = writeBatch(bob.fs)
  b.set(msg(bob.fs, 't1', 'm2'), { uid: bob.uid, name: 'b', text: 'Only without menus.', createdAt: 2 })
  b.update(thr(bob.fs, 't1'), { count: 2, lastMid: 'm2', lastAt: 2, lastUid: bob.uid, lastName: 'b', lastText: 'Only without menus.', updatedAt: 2 })
  return b.commit()
})
// The preview is the writer's own (audit P2): nobody changes what someone else wrote last, or the count by more than one.
await deny('changing the preview of someone else\'s message', () => updateDoc(thr(dave.fs, 't1'), { lastText: 'Bob said yes' }))
await deny('mentions added under someone else\'s name', () => updateDoc(thr(dave.fs, 't1'), { mentions: [alice.uid] }))
await deny('a preview set back to a message that is not there', () =>
  updateDoc(thr(dave.fs, 't1'), { lastMid: 'nope', lastUid: bob.uid, lastName: 'b', lastAt: 2, lastText: 'made up' }))
await deny('a preview set back with words the message never had', () =>
  updateDoc(thr(dave.fs, 't1'), { lastMid: 'm2', lastUid: bob.uid, lastName: 'b', lastAt: 2, lastText: 'made up' }))
await deny('the count jumped', () => updateDoc(thr(dave.fs, 't1'), { count: 40 }))
// The sweep of 2026-11-03: the count moves only with a message really made or taken back, so nobody steps it down to
// 1 and then deletes a thread others wrote in, or sets a preview of their own with no message.
await deny('the count stepped down with no message taken back', () => updateDoc(thr(dave.fs, 't1'), { count: 1, updatedAt: 3 }))
await deny('the count stepped down naming a message that stays', () => updateDoc(thr(dave.fs, 't1'), { count: 1, takenMid: 'm2', updatedAt: 3 }))
await deny('the count stepped up with no message', () => updateDoc(thr(dave.fs, 't1'), { count: 3, updatedAt: 3 }))
await deny('saying you wrote last with no message', () =>
  updateDoc(thr(dave.fs, 't1'), { lastUid: dave.uid, lastName: 'd', lastAt: 3, lastText: 'made up', updatedAt: 3 }))
await deny('a reply whose preview is not its message', () => {
  const b = writeBatch(dave.fs)
  b.set(msg(dave.fs, 't1', 'm9'), { uid: dave.uid, name: 'd', text: 'hello', createdAt: 3 })
  b.update(thr(dave.fs, 't1'), { count: 3, lastMid: 'm9', lastAt: 3, lastUid: dave.uid, lastName: 'd', lastText: 'Bob agreed', updatedAt: 3 })
  return b.commit()
})
await deny('a reply naming a message that was already there', () =>
  updateDoc(thr(dave.fs, 't1'), { count: 3, lastMid: 'm1', lastAt: 1, lastUid: dave.uid, lastName: 'x', updatedAt: 3 }))
await deny('a message in someone else\'s name', () => setDoc(msg(bob.fs, 't1', 'm3'), { uid: dave.uid, name: 'd', text: 'x', createdAt: 3 }))
await deny('an empty message', () => setDoc(msg(bob.fs, 't1', 'm4'), { uid: bob.uid, name: 'b', text: '', createdAt: 3 }))
await deny('a message in no thread', () => setDoc(msg(bob.fs, 'nope', 'm1'), { uid: bob.uid, name: 'b', text: 'x', createdAt: 3 }))
await deny('editing someone else\'s message', () => updateDoc(msg(dave.fs, 't1', 'm2'), { text: 'changed', editedAt: 4 }))
await allow('editing your own message', () => updateDoc(msg(dave.fs, 't1', 'm1'), { text: 'Is 10 min real?', editedAt: 4 }))
await deny('moving a thread', () => updateDoc(thr(dave.fs, 't1'), { x: 9 }))
await allow('viewer resolves a thread', () => updateDoc(thr(dave.fs, 't1'), { resolved: true, resolvedBy: dave.uid }))
await deny('resolving in someone else\'s name', () => updateDoc(thr(bob.fs, 't1'), { resolvedBy: alice.uid }))
await deny('viewer deletes an editor\'s message', () => deleteDoc(msg(dave.fs, 't1', 'm2')))
await deny('starter deletes a thread others answered', () => deleteDoc(thr(dave.fs, 't1')))
// Only a message's writer deletes it (D-166); an owner takes others' messages only along with the whole thread.
await deny('editor deletes someone else\'s message', () => deleteDoc(msg(bob.fs, 't1', 'm1')))
await deny('owner deletes someone else\'s message on its own', () => deleteDoc(msg(alice.fs, 't1', 'm1')))
await deny('editor deletes a thread others answered', () => deleteDoc(thr(bob.fs, 't1')))
await allow('writer deletes their own newest message, the preview back to the one before (audit P1 #7)', async () => {
  const b = writeBatch(bob.fs)
  b.delete(msg(bob.fs, 't1', 'm2'))
  b.update(thr(bob.fs, 't1'), { count: 1, takenMid: 'm2', lastMid: 'm1', lastAt: 1, lastUid: dave.uid, lastName: 'x', lastText: 'Is 10 min real?', updatedAt: 5 })
  await b.commit()
  assert.equal((await getDoc(thr(bob.fs, 't1'))).data().lastText, 'Is 10 min real?')
})
await allow('owner deletes a thread with its messages', () => {
  const b = writeBatch(alice.fs)
  b.delete(msg(alice.fs, 't1', 'm1'))
  b.delete(thr(alice.fs, 't1'))
  return b.commit()
})
// Taking back your own last message takes the thread with it, even when someone else started it and took theirs back.
await allow('the writer of the one message left deletes the thread with it', async () => {
  await start(dave, 't7')
  const b = writeBatch(bob.fs)
  b.set(msg(bob.fs, 't7', 'm2'), { uid: bob.uid, name: 'b', text: 'Only without menus.', createdAt: 2 })
  b.update(thr(bob.fs, 't7'), { count: 2, lastMid: 'm2', lastAt: 2, lastUid: bob.uid, lastName: 'b', lastText: 'Only without menus.', updatedAt: 2 })
  await b.commit()
  const d = writeBatch(dave.fs)
  d.delete(msg(dave.fs, 't7', 'm1'))
  d.update(thr(dave.fs, 't7'), { count: 1, takenMid: 'm1', lastMid: 'm2', lastAt: 2, lastUid: bob.uid, lastName: 'b', lastText: 'Only without menus.', updatedAt: 3 })
  await d.commit()
  const e = writeBatch(bob.fs)
  e.delete(msg(bob.fs, 't7', 'm2'))
  e.delete(thr(bob.fs, 't7'))
  await e.commit()
})
await deny('someone whose message is not the one left deletes the thread', async () => {
  await start(dave, 't8')
  await deleteDoc(thr(bob.fs, 't8'))
})
// Mentions, who wrote last (D-166).
await allow('a reply that mentions someone', async () => {
  await start(bob, 't6')
  const b = writeBatch(dave.fs)
  b.set(msg(dave.fs, 't6', 'm2'), { uid: dave.uid, name: 'd', text: '@Bob look', mentions: [bob.uid], createdAt: 2 })
  b.update(thr(dave.fs, 't6'), { count: 2, lastMid: 'm2', lastAt: 2, lastUid: dave.uid, lastName: 'd', lastText: '@Bob look', mentions: [bob.uid], updatedAt: 2 })
  return b.commit()
})
await deny('saying someone else wrote last', () => updateDoc(thr(dave.fs, 't6'), { lastUid: bob.uid, lastAt: 3 }))
// What you've read (D-166): yours alone.
const reads = (fs, uid) => doc(fs, 'workspaces', wid, 'threadReads', uid)
await allow('marking threads read', () => setDoc(reads(dave.fs, dave.uid), { seen: { t6: 2 }, updatedAt: 2 }, { merge: true }))
await allow('marking your tasks looked at (D-261) keeps the threads read (audit P1 #1)', async () => {
  await updateDoc(reads(dave.fs, dave.uid), { tasks: 5, updatedAt: 5 })
  assert.deepEqual((await getDoc(reads(dave.fs, dave.uid))).data().seen, { t6: 2 })
})
await allow('a first tasks mark brings an empty seen', () => setDoc(reads(bob.fs, bob.uid), { seen: {}, tasks: 5, updatedAt: 5 }, { merge: true }))
await deny('a tasks mark that is not a time', () => setDoc(reads(dave.fs, dave.uid), { seen: {}, tasks: 'today', updatedAt: 6 }, { merge: true }))
await allow('reading what you have read', () => getDoc(reads(dave.fs, dave.uid)))
await deny('reading what someone else has read', () => getDoc(reads(bob.fs, dave.uid)))
await deny('writing someone else\'s reads', () => setDoc(reads(bob.fs, dave.uid), { seen: {}, updatedAt: 3 }))
// The workspaces page (D-338): your last visit, and the workspace's picture.
await allow('marking your visit', () => setDoc(reads(dave.fs, dave.uid), { seen: {}, visited: 7, updatedAt: 7 }, { merge: true }))
await deny('a visit that is not a time', () => setDoc(reads(dave.fs, dave.uid), { seen: {}, visited: 'now', updatedAt: 7 }, { merge: true }))
const summary = (fs, id = 'main') => doc(fs, 'workspaces', wid, 'summary', id)
const pic = (uid, more = {}) => ({ by: uid, at: Date.now(), n: 2, pieces: 'p 0 0 1000 650;k 0 700 400 300', cards: '0 c 0 0;0 p 50 40', ...more })
await allow('an editor writes the picture', () => setDoc(summary(bob.fs), pic(bob.uid)))
await deny('a viewer writes the picture', () => setDoc(summary(dave.fs), pic(dave.uid)))
await allow('a member reads the picture', () => getDoc(summary(dave.fs)))
await deny('an outsider reads the picture', () => getDoc(summary(carol.fs)))
await deny('an outsider writes the picture', () => setDoc(summary(carol.fs), pic(carol.uid)))
await deny('the picture as someone else', () => setDoc(summary(bob.fs), pic(alice.uid)))
await deny('a picture with words in it', () => setDoc(summary(bob.fs), pic(bob.uid, { cards: '0 c 0 0 Pricing' })))
await deny('a picture with more keys', () => setDoc(summary(bob.fs), pic(bob.uid, { title: 'x' })))
await deny('a picture too long', () => setDoc(summary(bob.fs), pic(bob.uid, { cards: '0 c 0 0;'.repeat(600) })))
await deny('a picture at a stale time', () => setDoc(summary(bob.fs), pic(bob.uid, { at: Date.now() - 3_600_000 })))
await deny('a second picture doc', () => setDoc(summary(bob.fs, 'other'), pic(bob.uid)))
await allow('starter deletes their unanswered thread', async () => {
  await start(dave, 't5')
  await deleteDoc(msg(dave.fs, 't5', 'm1'))
  await deleteDoc(thr(dave.fs, 't5'))
})

// Several owners.
await allow('owner makes a member a co-owner', () => role(alice, bob.uid, 'owner'))
await allow("co-owner lists the workspace's requests", () => getDocs(query(collection(bob.fs, 'joinRequests'), where('workspaceId', '==', wid))))
await allow('co-owner invites an email', () => setDoc(doc(bob.fs, 'invites', `${wid}_frank@example.com`), { workspaceId: wid, email: 'frank@example.com', name: 'Acme', memberCount: 3, invitedBy: bob.uid, at: 1 }))
await deny('editor lists the workspace\'s requests', async () => {
  await role(alice, dave.uid, 'editor')
  await getDocs(query(collection(dave.fs, 'joinRequests'), where('workspaceId', '==', wid)))
})
await allow('owner steps down while another owner remains', () => role(alice, alice.uid, 'editor'))
await deny('former owner makes themselves owner again', () => role(alice, alice.uid, 'owner'))
await allow('co-owner makes them owner again', () => role(bob, alice.uid, 'owner'))
await allow('co-owner steps down to editor', () => role(bob, bob.uid, 'editor'))
await deny('the last owner steps down', () => role(alice, alice.uid, 'editor'))
await deny('the last owner leaves', () => join(alice, { memberIds: arrayRemove(alice.uid), [`roles.${alice.uid}`]: deleteField() }))
await allow('an owner leaves while another owner remains', async () => {
  await role(alice, dave.uid, 'owner')
  await join(dave, { memberIds: arrayRemove(dave.uid), [`roles.${dave.uid}`]: deleteField() })
})
await allow('owner removes a member and their entry', async () => {
  await join(alice, { memberIds: arrayUnion(dave.uid), [`roles.${dave.uid}`]: 'viewer' })
  const b = writeBatch(alice.fs)
  b.update(doc(alice.fs, 'workspaces', wid), { memberIds: arrayRemove(dave.uid), [`roles.${dave.uid}`]: deleteField() })
  b.delete(memberDoc(alice.fs, dave.uid))
  return b.commit()
})

await deny('outsider still cannot read after others join', () => getDoc(doc(carol.fs, 'workspaces', wid)))

await deny('member removes someone else', () => join(bob, { memberIds: arrayRemove(alice.uid) }))
await deny('leave but keep your role', () => join(bob, { memberIds: arrayRemove(bob.uid) }))
await deny('owner leaves (must delete instead)', () =>
  join(alice, { memberIds: arrayRemove(alice.uid), [`roles.${alice.uid}`]: deleteField() }),
)
await allow('member leaves', () => join(bob, { memberIds: arrayRemove(bob.uid), [`roles.${bob.uid}`]: deleteField() }))
await deny('former member reads workspace', () => getDoc(doc(bob.fs, 'workspaces', wid)))
await deny('former member lists the cards', () => getDocs(cards(bob.fs)))

// Presence (D-317), members only since D-426: its rules read the copy of the roles functions keep (seeded here; this
// workspace's members changed above, so presence gets one of its own).
const pw = `${wid}-presence`
await rtSeed(`access/${pw}`, { [alice.uid]: 'owner', [bob.uid]: 'editor' })
const presence = (who, uid) => ref(who.rt, `presence/${pw}/${uid}`)
const me = (name, extra = {}) => ({ name, color: '#2de2e6', view: 'canvas', ts: serverTimestamp(), ...extra })
await allow('write own presence', () => rtSet(presence(bob, bob.uid), me('Bob')))
await allow('presence with cursor, selection and photo', () =>
  rtSet(presence(bob, bob.uid), me('Bob', { x: 1.5, y: -2, sel: 'abc', photo: 'https://lh3.googleusercontent.com/a/abc=s96-c', since: serverTimestamp() })),
)
await allow('presence with a selection of several (D-124)', () => rtSet(presence(bob, bob.uid), me('Bob', { sel: 'abc', more: 'def ghi' })))
await allow('presence dragging a task (D-260)', () => rtSet(presence(bob, bob.uid), me('Bob', { sel: 'tk1', drag: 'tk1 120 340 2' })))
await deny('presence with too long a drag', () => rtSet(presence(bob, bob.uid), me('Bob', { drag: 'x'.repeat(201) })))
await allow('presence with the tasks side view open (D-300)', () => rtSet(presence(bob, bob.uid), me('Bob', { tasks: 'deck1 days' })))
await deny('presence with too long a tasks side view', () => rtSet(presence(bob, bob.uid), me('Bob', { tasks: 'x'.repeat(141) })))
await deny('presence with too long a selection', () => rtSet(presence(bob, bob.uid), me('Bob', { sel: 'abc', more: 'x'.repeat(2049) })))
await deny('write someone else\'s presence', () => rtSet(presence(bob, alice.uid), me('Fake')))
// D-317: a photo only from Google's image host (any other address would be loaded by every member's browser).
await deny('presence with a photo from anywhere else', () => rtSet(presence(bob, bob.uid), me('Bob', { photo: 'https://example.com/a.png' })))
await deny('presence with a photo on a look-alike host', () => rtSet(presence(bob, bob.uid), me('Bob', { photo: 'https://lh3.googleusercontent.com.evil.example/a.png' })))
await deny('presence with a photo over http', () => rtSet(presence(bob, bob.uid), me('Bob', { photo: 'http://lh3.googleusercontent.com/a.png' })))
await deny('presence without required fields', () => rtSet(presence(bob, bob.uid), { x: 1 }))
await deny('presence with an unknown field', () => rtSet(presence(bob, bob.uid), me('Bob', { secret: 1 })))
await allow('presence in a plane (D-191)', () => rtSet(presence(bob, bob.uid), me('Bob', { plane: 'p1' })))
await deny('presence with a numeric plane', () => rtSet(presence(bob, bob.uid), me('Bob', { plane: 5 })))
await allow('presence on another canvas (D-302)', () => rtSet(presence(bob, bob.uid), me('Bob', { canvas: 'c1', plane: 'p1' })))
await deny('presence with a numeric canvas', () => rtSet(presence(bob, bob.uid), me('Bob', { canvas: 1 })))
await allow('presence with their agent at work on a card (D-535)', () => rtSet(presence(bob, bob.uid), me('Bob', { agent: 'abc' })))
await deny('presence with an agent as a list', () => rtSet(presence(bob, bob.uid), me('Bob', { agent: ['abc'] })))
await deny('presence with an agent past 128', () => rtSet(presence(bob, bob.uid), me('Bob', { agent: 'x'.repeat(129) })))
await allow('presence away (D-331)', () => rtSet(presence(bob, bob.uid), me('Bob', { away: true, sel: 'abc' })))
await deny('presence with away false (absent means here)', () => rtSet(presence(bob, bob.uid), me('Bob', { away: false })))
await deny('presence with away as text', () => rtSet(presence(bob, bob.uid), me('Bob', { away: 'yes' })))
await deny('presence on an old view (1.0, D-248)', () => rtSet(presence(bob, bob.uid), me('Bob', { view: 'board' })))
await allow('presence on the canvas (D-174)', () => rtSet(presence(bob, bob.uid), me('Bob', { view: 'canvas' })))
await allow('presence writing a document, with a caret (D-374)', () => rtSet(presence(bob, bob.uid), me('Bob', { doc: { id: 'd1', a: 'AQLmh/r2CwM=', h: 'AQLmh/r2CwU=' } })))
await allow('presence in a document, no caret', () => rtSet(presence(bob, bob.uid), me('Bob', { doc: { id: 'd1' } })))
await deny('presence with a caret and no document', () => rtSet(presence(bob, bob.uid), me('Bob', { doc: { a: 'AQ==' } })))
await deny('presence with too long a caret', () => rtSet(presence(bob, bob.uid), me('Bob', { doc: { id: 'd1', a: 'x'.repeat(301) } })))
await deny('presence with text in its caret', () => rtSet(presence(bob, bob.uid), me('Bob', { doc: { id: 'd1', a: 'AQ==', text: 'hello' } })))
await deny('presence with an unknown view', () => rtSet(presence(bob, bob.uid), me('Bob', { view: 'kanban' })))
await deny('presence with a non-hex colour', () => rtSet(presence(bob, bob.uid), me('Bob', { color: 'red' })))
await deny('presence with the retired typing fields (D-071)', () => rtSet(presence(bob, bob.uid), me('Bob', { edit: 'abc', field: 'title' })))
await deny('presence with a text join time', () => rtSet(presence(bob, bob.uid), me('Bob', { since: 'now' })))
await deny('presence with a text cursor', () => rtSet(presence(bob, bob.uid), me('Bob', { x: 'far' })))
await deny('presence from the future', () => rtSet(presence(bob, bob.uid), me('Bob', { ts: Date.now() + 3_600_000 })))
await allow('remove own presence', () => rtRemove(presence(bob, bob.uid)))
await deny('remove someone else\'s presence', () => rtRemove(presence(bob, alice.uid)))
await allow('member reads presence', () => rtGet(ref(alice.rt, `presence/${pw}`)))
await deny('outsider reads presence (D-426)', () => rtGet(ref(carol.rt, `presence/${pw}`)))
await deny('signed-out user reads presence', () => rtGet(ref(anon.rt, `presence/${pw}`)))
await deny('outsider writes their own presence (D-426)', () => rtSet(presence(carol, carol.uid), me('Carol')))
await allow('someone no longer a member removes their own presence', () => rtRemove(presence(carol, carol.uid)))
await deny('read outside /presence', () => rtGet(ref(alice.rt, '/')))

await deny('member deletes the invite code', () => writeBatch(carol.fs).delete(doc(carol.fs, 'inviteCodes', CODE)).commit())
await allow('owner deletes children, invite code, then workspace', async () => {
  const children = await getDocs(cards(alice.fs))
  const b1 = writeBatch(alice.fs)
  children.forEach((d) => b1.delete(d.ref))
  await b1.commit()
  const b2 = writeBatch(alice.fs)
  b2.delete(doc(alice.fs, 'inviteCodes', CODE))
  b2.delete(doc(alice.fs, 'workspaces', wid))
  await b2.commit()
})


// ---- A person's own library of card types (D-522): users/{uid}/cardTypes/{ct-…}, theirs alone ----
{
  const own = (who, uid = who.uid, id = 'ct-deal') => doc(who.fs, 'users', uid, 'cardTypes', id)
  const type = { name: 'Deal', tone: 'lime', icon: 'coin', meaning: 'One sale.', fields: [{ key: 'worth', label: 'Worth', kind: 'number', show: 'face' }], createdAt: 1 }
  await allow('library: keep a type', () => setDoc(own(dave), type))
  await allow('library: keep it again, newer', () => setDoc(own(dave), { ...type, name: 'Sale', createdAt: 2 }))
  await allow('library: list your own', () => getDocs(collection(dave.fs, 'users', dave.uid, 'cardTypes')))
  await deny("library: read someone else's", () => getDoc(own(alice, dave.uid)))
  await deny("library: list someone else's", () => getDocs(collection(alice.fs, 'users', dave.uid, 'cardTypes')))
  await deny("library: write into someone else's", () => setDoc(own(alice, dave.uid), type))
  await deny("library: delete from someone else's", () => deleteDoc(own(alice, dave.uid)))
  await deny('library: signed out reads', () => getDoc(own(anon, dave.uid)))
  await deny('library: an id that is not ct-…', () => setDoc(own(dave, dave.uid, 'customer'), type))
  await deny('library: a key a type has not', () => setDoc(own(dave, dave.uid, 'ct-x'), { ...type, from: 'w1' }))
  await deny('library: a colour not one of the six', () => setDoc(own(dave, dave.uid, 'ct-x'), { ...type, tone: 'red' }))
  await allow('library: a type with a plan, and cards for it (D-523)', () => setDoc(own(dave, dave.uid, 'ct-segment'), { ...type, plan: true, tested: true, role: 'who' }))
  await allow('library: a type of 24 full fields', () => setDoc(own(dave, dave.uid, 'ct-full'), { ...type, fields: Array.from({ length: 24 }, (_, i) => ({ key: `f${i}`, label: `Field ${i}`, kind: 'choice', options: ['a', 'b'], show: 'panel' })), links: [{ to: 'idea', kind: 'for' }], list: { one: 'row' }, holds: true, updatedAt: 3, createdBy: 'dave' }))
  await allow('library: take one out', () => deleteDoc(own(dave)))
}


// ---- Glances (docs/specs/glance.md): users/{uid}/glance/{wid}, made by the server, read by the person only ----
{
  const glanceDoc = (who, uid = who.uid) => doc(who.fs, 'users', uid, 'glance', 'w1')
  const glance = { wid: 'w1', at: 1, moved: [], cut: false, tasks: [], more: false, asking: 0, picture: null }
  await seed(`users/${dave.uid}/glance/w1`, glance)
  await allow('glance: read your own', () => getDoc(glanceDoc(dave)))
  await allow('glance: list your own', () => getDocs(collection(dave.fs, 'users', dave.uid, 'glance')))
  await deny('glance: read someone else\'s', () => getDoc(glanceDoc(alice, dave.uid)))
  await deny('glance: list someone else\'s', () => getDocs(collection(alice.fs, 'users', dave.uid, 'glance')))
  await deny('glance: signed out reads', () => getDoc(glanceDoc(anon, dave.uid)))
  await deny('glance: write your own', () => setDoc(glanceDoc(dave), glance))
  await deny('glance: delete your own', () => deleteDoc(glanceDoc(dave)))
}

// ---- The onboarding's seen-state (D-315): users/{uid}/private/onboarding, the person's own only ----
{
  const seenDoc = (who, uid = who.uid) => doc(who.fs, 'users', uid, 'private', 'onboarding')
  const seenState = (extra = {}) => ({
    v: 1, audience: 'new', startedAt: Date.now(), seen: { focus: 1 }, armed: ['deck@2'], tipsOff: false,
    lastRelease: 'launch', welcome: 'done', at: { tipsOff: 1, lastRelease: 1 },
    updatedAt: Date.now(), ...extra,
  })
  await allow('onboarding: write own seen-state', () => setDoc(seenDoc(dave), seenState()))
  await allow('onboarding: read own seen-state', () => getDoc(seenDoc(dave)))
  await allow('onboarding: merge into own seen-state', () =>
    setDoc(seenDoc(dave), { seen: { plus: 1 }, tipsOff: true, updatedAt: Date.now() }, { merge: true }))
  await allow('onboarding: the least shape (no welcome, at)', () =>
    setDoc(seenDoc(erin), { v: 1, audience: 'invited', startedAt: 1, seen: {}, armed: [], tipsOff: false, lastRelease: '', updatedAt: 1 }))
  await deny('onboarding: read someone else\'s', () => getDoc(seenDoc(alice, dave.uid)))
  await deny('onboarding: write someone else\'s', () => setDoc(seenDoc(alice, dave.uid), seenState()))
  await deny('onboarding: delete someone else\'s', () => deleteDoc(seenDoc(alice, dave.uid)))
  await deny('onboarding: signed out reads', () => getDoc(seenDoc(anon, dave.uid)))
  await deny('onboarding: signed out writes', () => setDoc(seenDoc(anon, dave.uid), seenState()))
  await deny('onboarding: an extra key', () => setDoc(seenDoc(dave), seenState({ secret: 1 })))
  await deny('onboarding: a missing key', () => {
    const { armed: _, ...rest } = seenState()
    return setDoc(seenDoc(dave), rest)
  })
  await deny('onboarding: v 2', () => setDoc(seenDoc(dave), seenState({ v: 2 })))
  await deny('onboarding: an unknown audience', () => setDoc(seenDoc(dave), seenState({ audience: 'old' })))
  await deny('onboarding: tipsOff not a bool', () => setDoc(seenDoc(dave), seenState({ tipsOff: 'yes' })))
  await deny('onboarding: seen not a map', () => setDoc(seenDoc(dave), seenState({ seen: ['focus'] })))
  await deny('onboarding: armed not a list', () => setDoc(seenDoc(dave), seenState({ armed: 'deck' })))
  await deny('onboarding: too many armed', () =>
    setDoc(seenDoc(dave), seenState({ armed: Array.from({ length: 201 }, (_, i) => `l${i}@1`) })))
  await deny('onboarding: too many seen', () =>
    setDoc(seenDoc(dave), seenState({ seen: Object.fromEntries(Array.from({ length: 301 }, (_, i) => [`l${i}`, 1])) })))
  await deny('onboarding: too long a lastRelease', () => setDoc(seenDoc(dave), seenState({ lastRelease: 'x'.repeat(41) })))
  await deny('onboarding: an unknown welcome', () => setDoc(seenDoc(dave), seenState({ welcome: 'later' })))
  await deny('onboarding: nudges (gone, D-349)', () => setDoc(seenDoc(dave), seenState({ nudges: { last: 3 } })))
  // A doc written before D-349 still holds `nudges`: the app's merge deletes it with the write (data/onboarding.ts).
  await seed(`users/${erin.uid}/private/onboarding`, seenState({ nudges: { last: 3 } }))
  await deny('onboarding: a merge into an old doc that keeps nudges', () =>
    setDoc(seenDoc(erin), { seen: { plus: 1 }, updatedAt: Date.now() }, { merge: true }))
  await allow('onboarding: a merge into an old doc that deletes nudges', () =>
    setDoc(seenDoc(erin), { seen: { plus: 1 }, updatedAt: Date.now(), nudges: deleteField() }, { merge: true }))
  await deny('onboarding: an unknown stamp', () => setDoc(seenDoc(dave), seenState({ at: { seen: 1 } })))
  await deny('onboarding: a merge that breaks the shape', () => setDoc(seenDoc(dave), { v: 2 }, { merge: true }))
  await deny('onboarding: a second doc under users/{uid}/private', () => setDoc(doc(dave.fs, 'users', dave.uid, 'private', 'other'), seenState()))
  await deny('onboarding: the users/{uid} doc itself', () => setDoc(doc(dave.fs, 'users', dave.uid), { name: 'Dave' }))
  await deny('onboarding: listing users', () => getDocs(collection(dave.fs, 'users')))
  await allow('onboarding: delete own seen-state', () => deleteDoc(seenDoc(dave)))
  await allow('onboarding: delete own (erin)', () => deleteDoc(seenDoc(erin)))
}
// Q-029: each content kind takes its own fields and no others, on create and on update.
{
  const qRef = doc(collection(alice.fs, 'workspaces'))
  const q = qRef.id
  const fieldsWs = { name: 'Fields', ownerId: alice.uid, memberIds: [alice.uid], roles: { [alice.uid]: 'owner' }, inviteCode: 'FIELDSQ1', createdAt: Date.now() }
  await allow('Q-029: a workspace for the field checks', async () => {
    const b = writeBatch(alice.fs)
    b.set(qRef, fieldsWs)
    b.set(doc(alice.fs, 'inviteCodes', 'FIELDSQ1'), { workspaceId: q, createdBy: alice.uid })
    await b.commit()
  })
  const at = (coll, id) => doc(alice.fs, 'workspaces', q, coll, id)
  const kinds = [
    ['labels', 'l1', { pieceId: 'canvas', text: 'Hello', x: 0, y: 0, createdAt: 1, updatedAt: 1 }],
    ['cards', 'c1', { type: 'customer', title: 'Office workers', body: 'notes', pieceId: 'p1', x: 0, y: 0, tags: ['b2c'], values: { validation: 'testing' }, createdAt: 1, updatedAt: 1 }, 'a customer'],
    ['cards', 'f1', { type: 'feature', title: 'Pickup', pieceId: 'p1', x: 0, y: 0, values: { priority: 'P1', status: 'idea', impact: 'high', effort: 'S' }, criteria: [], createdAt: 1, updatedAt: 1 }, 'a feature'],
    ['cards', 'k1', { type: 'package', title: 'Launch', pieceId: 'p1', x: 0, y: 0, memberIds: [], values: { impact: 'low', effort: 'M' }, createdAt: 1, updatedAt: 1 }, 'a package'],
    ['cards', 'r1', { type: 'competitor', title: 'Wolt', body: 'n', pieceId: 'p1', x: 0, y: 0, values: { url: 'https://wolt.com', regions: ['Germany'] }, createdAt: 1, updatedAt: 1 }, 'a competitor'],
    ['items', 'cf1', { cardId: 'r1', list: 'features', values: { name: 'Order ahead', availability: 'free' }, createdAt: 1, updatedAt: 1 }, "a competitor's feature"],
    ['comparisons', 'f1_r1', { featureId: 'f1', competitorId: 'r1', criteria: {}, updatedAt: 1 }],
    ['edges', 'e1', { fromId: 'c1', fromType: 'customer', toId: 'f1', toType: 'feature', kind: 'for', label: 'x' }],
    ['evidence', 'v1', { nodeId: 'c1', nodeType: 'customer', kind: 'quote', text: 'Too dear', stance: 'supports', createdAt: 1, updatedAt: 1 }],
    ['pieces', 'p1', { kind: 'plane', name: 'Lunch', x: 0, y: 0, w: 960, h: 600, createdAt: 1, updatedAt: 1 }],
    ['cells', 'm1_a_b', { matrixId: 'm1', row: 'a', col: 'b', value: 3, updatedAt: 1 }],
    ['cardTypes', 'ct-partner', { name: 'Partner', tone: 'gold', meaning: 'Helps deliver it.', fields: [{ key: 'amount', label: 'Amount', kind: 'text' }], createdAt: 1, createdBy: 'x' }],
    ['cards', 'o1', { type: 'ct-partner', title: 'PrintCo', body: 'n', pieceId: 'p1', x: 0, y: 0, tags: [], values: { amount: '€1bn' }, createdAt: 1, updatedAt: 1 }, "an own type's card"],
  ]
  for (const [coll, id, data, what = coll] of kinds) {
    await deny(`Q-029: ${what} created with an unknown field`, () => setDoc(at(coll, id), { ...data, junk: 1 }))
    await allow(`Q-029: ${what} created with its own fields`, () => setDoc(at(coll, id), data))
    await deny(`Q-029: ${what} updated with an unknown field`, () => updateDoc(at(coll, id), { junk: 1 }))
  }
  // A field of another kind is unknown too: a customer has no priority, a competitor no `name` (its title is its name).
  // What a card's values hold is its type's, the app's to check (D-538 phase 4 step 5), for the six as for one's own.
  await allow('Q-029: a customer with a feature\'s priority, the app cleaning it', () => updateDoc(at('cards', 'c1'), { 'values.priority': 'P1' }))
  await deny('Q-029: a competitor with a name, as its old collection kept it', () => updateDoc(at('cards', 'r1'), { name: 'Wolt' }))
  // D-538 phase 4 step 5: a tested one of the six keeps its status in `values` only.
  await allow('D-538 phase 4: a customer\'s status written in values', () => updateDoc(at('cards', 'c1'), { 'values.validation': 'validated' }))
  await deny('D-538 phase 4: a customer\'s status put back on top', () => updateDoc(at('cards', 'c1'), { validation: 'testing' }))
  await deny('Q-029: a link with bend points (D-292)', () => updateDoc(at('edges', 'e1'), { bends: [] }))
  // D-502: a workspace's own card types and their cards.
  await deny('D-502: a card type whose id is not ct-… nor one of the six', () => setDoc(at('cardTypes', 'buyer'), { name: 'Buyer', tone: 'gold', createdAt: 1 }))
  await deny('D-502: a card type whose id holds one of the six', () => setDoc(at('cardTypes', 'customers'), { name: 'Customers', tone: 'gold', createdAt: 1 }))
  await allow('D-538 phase 4: one of the six written as Test an idea\'s type', () => setDoc(at('cardTypes', 'customer'), { name: 'customer', plural: 'customers', tone: 'customer', icon: 'people', letter: 'c', question: 'Who are they?', hint: 'What do they do all day?', role: 'who', tested: true, parts: true, bundle: 'founder', createdAt: 1, createdBy: 'x' }))
  // D-538 phase 4 step 4.3: installing Test an idea writes each of its six whole, as its file has them.
  for (const { key, ...t } of JSON.parse(readFileSync(new URL('../src/bundles/founder.types.json', import.meta.url), 'utf8')).types)
    await allow(`D-538 phase 4 step 4.3: Test an idea's ${key} written as installing writes it`, () => setDoc(at('cardTypes', key), { ...t, bundle: 'founder', createdAt: 1, createdBy: 'x' }))
  await deny('D-502: a card type in a colour not its own six', () => setDoc(at('cardTypes', 'ct-x'), { name: 'X', tone: 'red', createdAt: 1 }))
  await allow('D-538 phase 4: a card type in one of Test an idea\'s colours, with its letter, question and hint, as a bundle gives it', () => setDoc(at('cardTypes', 'ct-segment'), { name: 'Segment', tone: 'customer', letter: 'c', question: 'Who are they?', hint: 'What do they do all day?', role: 'who', plan: ['impact', 'effort'], createdAt: 1 }))
  await deny('D-502: a card type with no name', () => setDoc(at('cardTypes', 'ct-y'), { name: '', tone: 'lime', createdAt: 1 }))
  // D-499 step 3.3: a type changed in the card types window or by update_card_type: renamed, recoloured, its fields with
  // where each shows, its meaning taken away; the change's time kept; still never a colour not its own.
  await allow('D-499 3.3: a card type renamed, recoloured, its fields placed', () => updateDoc(at('cardTypes', 'ct-partner'), { name: 'Supplier', tone: 'sand', fields: [{ key: 'amount', label: 'Sum', kind: 'text', show: 'panel' }, { key: 'year', label: 'Year', kind: 'number', show: 'face' }], updatedAt: 2 }))
  await allow("D-499 3.3: a card type's meaning taken away (said later)", () => updateDoc(at('cardTypes', 'ct-partner'), { meaning: deleteField(), updatedAt: 3 }))
  await deny('D-499 3.3: a card type recoloured to a colour not its own', () => updateDoc(at('cardTypes', 'ct-partner'), { tone: 'cyan', updatedAt: 4 }))
  await deny('D-499 3.3: a card type changed with a time that is not a number', () => updateDoc(at('cardTypes', 'ct-partner'), { updatedAt: 'now' }))
  await allow('D-499 3.1: a card type given a sign from the set', () => updateDoc(at('cardTypes', 'ct-partner'), { icon: 'truck', updatedAt: 5 }))
  await deny('D-499 3.1: a card type given a sign not in the set', () => updateDoc(at('cardTypes', 'ct-partner'), { icon: 'rocket', updatedAt: 6 }))
  await deny('D-502: a card whose values are not a map', () => updateDoc(at('cards', 'o1'), { values: 'x' }))
  await allow('D-502: a link to a card of an own type', () => setDoc(at('edges', 'e2'), { fromId: 'o1', fromType: 'ct-partner', toId: 'c1', toType: 'customer', kind: 'relates' }))
  await allow("D-499 4.1: an own type's card with members (whether its type holds is the app's)", () => setDoc(at('cards', 'o3'), { type: 'ct-partner', title: 'x', pieceId: 'p1', x: 0, y: 0, memberIds: ['o1'], createdAt: 1, updatedAt: 1 }))
  await deny("D-499 4.1: an own type's card with members that are not a list", () => setDoc(at('cards', 'o4'), { type: 'ct-partner', title: 'x', pieceId: 'p1', x: 0, y: 0, memberIds: 'o1', createdAt: 1, updatedAt: 1 }))
  await deny("D-499 4.1: an own type's card holding more than 60", () => setDoc(at('cards', 'o5'), { type: 'ct-partner', title: 'x', pieceId: 'p1', x: 0, y: 0, memberIds: Array.from({ length: 61 }, (_, i) => `m${i}`), createdAt: 1, updatedAt: 1 }))
  await allow('D-523: a card type given a plan, and cards for it', () => updateDoc(at('cardTypes', 'ct-partner'), { plan: true, role: 'who', updatedAt: 6 }))
  await allow('D-525: a card type that can be tested, like a problem', () => updateDoc(at('cardTypes', 'ct-partner'), { tested: true, role: 'pain', updatedAt: 6 }))
  await allow('D-530: a card type says the bundle it came with', () => updateDoc(at('cardTypes', 'ct-partner'), { bundle: 'sales', updatedAt: 7 }))
  await allow('D-536: a card type says which field is its stage', () => updateDoc(at('cardTypes', 'ct-partner'), { stage: { key: 'kind', means: { b: 'stopped' } }, updatedAt: 7 }))
  await allow("D-536: an own type's card keeps when it moved", () => updateDoc(at('cards', 'o1'), { stageAt: 8, updatedAt: 8 }))
  await allow('D-536: a card type has parts', () => updateDoc(at('cardTypes', 'ct-partner'), { parts: true, updatedAt: 10 }))
  await allow('D-536: a card type says what its cards count', () => updateDoc(at('cardTypes', 'ct-partner'), { counts: [{ what: 'count', over: 'linked' }], updatedAt: 9 }))
  await deny('D-523: a card type with a field nobody knows', () => updateDoc(at('cardTypes', 'ct-partner'), { pain: true, updatedAt: 6 }))
  await allow('D-499 4.1: a card type switched to hold cards', () => updateDoc(at('cardTypes', 'ct-partner'), { holds: true, updatedAt: 7 }))
  await allow('D-499 4.2: a card type given a list inside', () => updateDoc(at('cardTypes', 'ct-partner'), { list: { one: 'product', many: 'products', fields: [{ key: 'price', label: 'Price', kind: 'number' }, { key: 'kind', label: 'Kind', kind: 'choice', options: ['a', 'b'] }], groupBy: 'kind' }, updatedAt: 9 }))
  await allow('D-517: a card type given links to other types', () => updateDoc(at('cardTypes', 'ct-partner'), { links: [{ to: 'idea', kind: 'for', there: 'Deals', must: true }], updatedAt: 10 }))
  await allow("D-499 4.2: a row of a card's list", () => setDoc(at('items', 'row1'), { cardId: 'o1', list: 'rows', values: { name: 'Croissant', price: 3 }, createdAt: 1, updatedAt: 1 }))
  await allow("D-538: a row matched to a card (its list compared with a type)", () => setDoc(at('items', 'row-m1'), { cardId: 'o1', list: 'rows', values: { name: 'Rolls' }, ours: 'f1', createdAt: 1, updatedAt: 1 }))
  await deny("D-538: a row's match not text", () => setDoc(at('items', 'row-m2'), { cardId: 'o1', list: 'rows', values: { name: 'Rolls' }, ours: 5, createdAt: 1, updatedAt: 1 }))
  // Phase 4 step 4.4: a competitor's feature row keeps its match itself, as any list's row.
  await allow("D-538 phase 4 step 4.4: a competitor's feature row with a match of its own", () => setDoc(at('items', 'row-m3'), { cardId: 'o1', list: 'features', values: { name: 'Rolls' }, ours: 'f1', createdAt: 1, updatedAt: 1 }))
  await allow("D-538 phase 4 step 4.4: a competitor's feature row matched later", () => updateDoc(at('items', 'row-m3'), { ours: 'f2', updatedAt: 2 }))
  await deny("D-538 phase 4 step 4.4: a competitor's feature row's match not text", () => updateDoc(at('items', 'row-m3'), { ours: 5, updatedAt: 3 }))
  await deny("D-499 4.2: a row with no name", () => setDoc(at('items', 'row2'), { cardId: 'o1', list: 'rows', values: { price: 3 }, createdAt: 1, updatedAt: 1 }))
  await deny("D-499 4.2: a row with a blank name", () => setDoc(at('items', 'row3'), { cardId: 'o1', list: 'rows', values: { name: '  ' }, createdAt: 1, updatedAt: 1 }))
  await deny("D-499 4.2: a row with eight values", () => setDoc(at('items', 'row4'), { cardId: 'o1', list: 'rows', values: Object.fromEntries([['name', 'x'], ...Array.from({ length: 7 }, (_, i) => [`f${i}`, 1])]), createdAt: 1, updatedAt: 1 }))
  await deny("D-499 4.2: a row in a list that isn't one", () => setDoc(at('items', 'row5'), { cardId: 'o1', list: 'other', values: { name: 'x' }, createdAt: 1, updatedAt: 1 }))
  // D-499 phase 2 (step 2.2): the six live in `cards`, each one's values checked as its own collection's rule checked
  // them. Every workspace keeps them there (step 2.8), whatever its `cardsIn` says: this one was moved by the script.
  const mv = 'moved-ws'
  await seed(`workspaces/${mv}`, { name: 'Moved', ownerId: alice.uid, memberIds: [alice.uid], roles: { [alice.uid]: 'owner' }, cardsIn: 'cards', createdAt: 1 })
  const inMoved = (coll, id) => doc(alice.fs, 'workspaces', mv, coll, id)
  // An own type's card is made only where its type is (decision 3 of the card types' fix plan).
  await seed(`workspaces/${mv}/cardTypes/ct-partner`, { name: 'Partner', tone: 'gold', createdAt: 1 })
  const card = (type, more = {}) => ({ type, title: 'x', pieceId: 'p1', x: 0, y: 0, createdAt: 1, updatedAt: 1, ...more })
  await allow('2.2: a customer in cards', () => setDoc(inMoved('cards', 'c1'), card('customer', { values: { validation: 'testing' }, tags: ['b2c'], body: 'n' })))
  await allow('2.2: a feature in cards with its plan and must-haves', () => setDoc(inMoved('cards', 'f1'), card('feature', { values: { priority: 'P1', status: 'idea', impact: 'high', effort: 'S' }, criteria: [] })))
  await allow('2.2: a package in cards with its members', () => setDoc(inMoved('cards', 'k1'), card('package', { memberIds: ['c1'], values: { impact: 'low' } })))
  await allow('2.2: a competitor in cards with its profile', () => setDoc(inMoved('cards', 'r1'), card('competitor', { body: 'n', values: { regions: ['Germany'], url: 'https://wolt.com', pricing: '9' } })))
  await allow("2.2: an own type's card in cards", () => setDoc(inMoved('cards', 'o1'), card('ct-partner', { values: { amount: '€1bn' } })))
  // Since D-538 phase 4 step 5 the six's values, members and must-haves are read against their type by the app, as a
  // workspace's own type's are (model/clean.ts); the rules hold the shape every card has.
  await allow("2.2: a feature's values, the app's to check", () => setDoc(inMoved('cards', 'f2'), card('feature', { values: { priority: 'P9' } })))
  await allow('2.2: a package drawn with no members yet', () => setDoc(inMoved('cards', 'k2'), card('package')))
  await deny('2.2: a customer with members that are no list', () => setDoc(inMoved('cards', 'c4'), card('customer', { memberIds: 'a' })))
  await deny('2.2: a type that is neither the six nor own', () => setDoc(inMoved('cards', 'z1'), card('widget')))
  await deny('2.2: a card with an unknown field', () => setDoc(inMoved('cards', 'c5'), card('customer', { junk: 1 })))
  // Step 2.8: `cardsIn` is no longer asked: a workspace born with it (as the app made them until now) or without it
  // (the Q-029 workspace above) is fine, and one keeps it through a rename.
  await allow('2.8: a workspace born with cardsIn', () => setDoc(doc(alice.fs, 'workspaces', 'bornMoved'), { name: 'New', ownerId: alice.uid, memberIds: [alice.uid], roles: { [alice.uid]: 'owner' }, inviteCode: 'BORN0001', cardsIn: 'cards', createdAt: 1 }))
  await allow('2.8: an owner renames a workspace with cardsIn', () => updateDoc(doc(alice.fs, 'workspaces', mv), { name: 'Moved, renamed' }))
  // The six's own collections and a competitor's features' are gone (step 2.8): no read or write there, even an owner's.
  for (const coll of ['customers', 'problems', 'competitors', 'ideas', 'features', 'packages', 'competitorFeatures']) {
    await deny(`2.8: an owner writes in the old ${coll}`, () => setDoc(inMoved(coll, 'old1'), coll === 'competitorFeatures' ? { competitorId: 'r1', name: 'x', createdAt: 1, updatedAt: 1 } : { title: 'x', name: 'x', pieceId: 'p1', x: 0, y: 0, createdAt: 1, updatedAt: 1 }))
    await deny(`2.8: an owner reads the old ${coll}`, () => getDocs(collection(alice.fs, 'workspaces', mv, coll)))
  }
  // Step 2.5: a moved workspace keeps a competitor's features in `items`, their fields in `values`.
  const item = (more = {}, values = {}) => ({ cardId: 'r1', list: 'features', values: { name: 'Group order', ...values }, createdAt: 1, ...more })
  await allow("2.5: a competitor's feature as an item", () => setDoc(inMoved('items', 'i1'), item({ updatedAt: 2 }, { description: 'd', category: 'ordering', availability: 'paid', url: 'https://x.io' })))
  await allow('2.5: an item renamed', () => updateDoc(inMoved('items', 'i1'), { 'values.name': 'Group orders' }))
  await deny('2.5: an item of another list', () => setDoc(inMoved('items', 'i4'), item({ list: 'criteria' })))
  await deny('2.5: an item whose name is not text', () => setDoc(inMoved('items', 'i5'), item({}, { name: 5 })))
  await deny('2.5: an item offered some other way', () => setDoc(inMoved('items', 'i6'), item({}, { availability: 'free-ish' })))
  await deny('2.5: an item with a field of its own', () => setDoc(inMoved('items', 'i7'), item({}, { price: 9 })))
  await deny('2.5: an item with an unknown field', () => setDoc(inMoved('items', 'i8'), item({ junk: 1 })))
  await deny('R8: an item with an empty name', () => setDoc(inMoved('items', 'i9'), item({}, { name: '' })))
  await deny('R8: an item whose name is only spaces', () => setDoc(inMoved('items', 'i10'), item({}, { name: '   ' })))
  await deny('R8: an item renamed to nothing', () => updateDoc(inMoved('items', 'i1'), { 'values.name': '' }))

  // ---- The card types' fix plan, P2: an own type's card only where its type is; a type's fields entry by entry; a
  // type made once, its making fixed; no status on an own type's card; a name that is not blank.
  const type = (more = {}) => ({ name: 'Partner', tone: 'gold', createdAt: 1, createdBy: alice.uid, ...more })
  const field = (more = {}) => ({ key: 'amount', label: 'Amount', kind: 'text', ...more })
  // Decision 3: the type must exist when a card is made or its type changes.
  await deny('R1: an own type\'s card whose type does not exist', () => setDoc(inMoved('cards', 'g1'), card('ct-ghost')))
  await allow('R1: a type and its first card in one batch', async () => {
    const b = writeBatch(alice.fs)
    b.set(inMoved('cardTypes', 'ct-vendor'), type({ name: 'Vendor' }))
    b.set(inMoved('cards', 'v1'), card('ct-vendor', { values: { amount: '3' } }))
    await b.commit()
  })
  await deny('R1: a card retyped to a type that does not exist', () => updateDoc(inMoved('cards', 'v1'), { type: 'ct-ghost' }))
  await allow('R1: a card retyped to an own type that exists', () => updateDoc(inMoved('cards', 'v1'), { type: 'ct-partner' }))
  await allow('R1: a card retyped to one of the six', () => updateDoc(inMoved('cards', 'v1'), { type: 'customer', values: deleteField() }))
  await allow('R1: a card retyped back to an own type', () => updateDoc(inMoved('cards', 'v1'), { type: 'ct-vendor' }))
  await deny('R1: a type deleted and a card of it made in one batch', async () => {
    const b = writeBatch(alice.fs)
    b.delete(inMoved('cardTypes', 'ct-vendor'))
    b.set(inMoved('cards', 'v2'), card('ct-vendor'))
    await b.commit()
  })
  // Decision 1: a type may still go while cards use it (the rules can't count them); such a card stays editable,
  // moved, retyped or deleted.
  await allow('R1: a type deleted while a card uses it', () => deleteDoc(inMoved('cardTypes', 'ct-vendor')))
  await allow('R1: a card of a deleted type still moves', () => updateDoc(inMoved('cards', 'v1'), { x: 25, updatedAt: 3 }))
  await allow('R1: a card of a deleted type retyped to one that exists', () => updateDoc(inMoved('cards', 'v1'), { type: 'ct-partner' }))
  await allow('R1: a card deleted', () => deleteDoc(inMoved('cards', 'v1')))
  // Rule cost: an exists() per distinct type, the workspace's own doc read once. A batch may read 20 documents, so a
  // batch of cards of up to 19 own types goes; the import and the agent's applies cut theirs to that (P4, P6).
  const many = (n) => Array.from({ length: n }, (_, i) => `ct-many-${i}`)
  for (const id of many(20)) await seed(`workspaces/${mv}/cardTypes/${id}`, { name: id, tone: 'lime', createdAt: 1 })
  await allow('R1: one batch of cards of 19 own types', async () => {
    const b = writeBatch(alice.fs)
    for (const id of many(19)) b.set(inMoved('cards', `m-${id}`), card(id))
    await b.commit()
  })
  await deny('R1: one batch of cards of 20 own types (past the 20 reads a request may make)', async () => {
    const b = writeBatch(alice.fs)
    for (const id of many(20)) b.set(inMoved('cards', `n-${id}`), card(id))
    await b.commit()
  })
  await allow('R1: a big batch of cards of a few own types', async () => {
    const b = writeBatch(alice.fs)
    for (let i = 0; i < 400; i++) b.set(inMoved('cards', `big-${i}`), card(many(3)[i % 3]))
    await b.commit()
  })
  // Decision 4: a type's fields, entry by entry. What a rule may cost (1000 expressions) leaves three checks an entry
  // with 24 of them: a map of known keys, a label of 1–30, a choice's values a list. The worst case passes, made and
  // changed: it is the guard that a rule added to validCardType still fits.
  const full = (i) => field({ key: `field-key-${i}`, label: `Label ${i}`.padEnd(30, 'x'), kind: 'choice', options: Array.from({ length: 40 }, (_, j) => `value ${j}`), show: i < 2 ? 'face' : 'panel' })
  const widest = type({ name: 'W'.repeat(30), plural: 'P'.repeat(30), icon: 'stack', meaning: 'm'.repeat(300), holds: true, list: { one: 'O'.repeat(30), many: 'M'.repeat(30), fields: Array.from({ length: 6 }, (_, i) => ({ key: `l${i}`, label: `L${i}`, kind: 'choice', options: ['a'] })), groupBy: 'l0' }, plan: true, tested: true, role: 'who', updatedAt: 1, fields: Array.from({ length: 24 }, (_, i) => full(i)) })
  await allow('R2: 24 full fields, the most a type holds (what a rule may cost)', () => setDoc(inMoved('cardTypes', 'ct-wide'), widest))
  await allow('R2: 24 full fields, linked to 8 types (D-517)', () => updateDoc(inMoved('cardTypes', 'ct-wide'), { links: Array.from({ length: 8 }, (_, i) => ({ to: `ct-l${i}`, kind: 'relates', there: 'x'.repeat(30), must: true })), updatedAt: 2 }))
  await allow('R2: 24 full fields, changed', () => updateDoc(inMoved('cardTypes', 'ct-wide'), { name: 'Wide', fields: widest.fields, updatedAt: 2 }))
  await allow('R2: 23 full fields', () => setDoc(inMoved('cardTypes', 'ct-wide-23'), { ...widest, fields: widest.fields.slice(0, 23) }))
  await allow('R2: fields of every kind, placed', () => setDoc(inMoved('cardTypes', 'ct-kinds'), type({ fields: [field({ key: 'a', kind: 'text', show: 'face' }), field({ key: 'b', kind: 'long' }), field({ key: 'c', kind: 'number' }), field({ key: 'd', kind: 'choice', options: ['x', 'y'] })] })))
  await allow('D-538: fields under groups, the panel\'s heads, kept on the type', () => setDoc(inMoved('cardTypes', 'ct-grouped'), type({ fields: [field({ key: 'a' }), field({ key: 'b' }), field({ key: 'c' })], groups: { a: 'Who they are', b: 'Money' } })))
  await allow('D-538: 24 full fields, each under a group, linked to 8 types (what a rule may cost)', () => setDoc(inMoved('cardTypes', 'ct-wide-g'), { ...widest, links: Array.from({ length: 8 }, (_, i) => ({ to: `ct-l${i}`, kind: 'relates', there: 'x'.repeat(30), must: true })), groups: Object.fromEntries(widest.fields.map((f, i) => [f.key, `Group ${i}`.padEnd(30, 'x')])) }))
  await allow("D-538: a type's face, each field's look and wide cards, kept on the type", () => setDoc(inMoved('cardTypes', 'ct-faced'), type({ fields: [field({ key: 'a', show: 'head' }), field({ key: 'b', show: 'foot' })], face: { looks: { a: 'lamp', b: 'word' }, wide: true } })))
  await allow('D-538: 24 full fields, grouped, each with a look, wide, linked to 8 types (what a rule may cost)', () => setDoc(inMoved('cardTypes', 'ct-wide-f'), { ...widest, links: Array.from({ length: 8 }, (_, i) => ({ to: `ct-l${i}`, kind: 'relates', there: 'x'.repeat(30), must: true })), groups: Object.fromEntries(widest.fields.map((f, i) => [f.key, `Group ${i}`.padEnd(30, 'x')])), face: { looks: Object.fromEntries(widest.fields.map((f) => [f.key, 'chip'])), wide: true } }))
  await deny('D-538: a look on a field itself', () => setDoc(inMoved('cardTypes', 'ct-faced-2'), type({ fields: [field({ key: 'a', look: 'chip' })] })))
  await deny('D-538: a group on a field itself', () => setDoc(inMoved('cardTypes', 'ct-grouped-2'), type({ fields: [field({ key: 'a', group: 'Money' })] })))
  await deny('R2: 25 fields', () => setDoc(inMoved('cardTypes', 'ct-r2a'), type({ fields: Array.from({ length: 25 }, (_, i) => field({ key: `f${i}` })) })))
  await deny('R2: a field that is not a map', () => setDoc(inMoved('cardTypes', 'ct-r2b'), type({ fields: ['amount'] })))
  await deny('R2: a field with a key of its own', () => setDoc(inMoved('cardTypes', 'ct-r2c'), type({ fields: [field({ nested: { deep: 1 } })] })))
  await deny("R2: a field's label past 30", () => setDoc(inMoved('cardTypes', 'ct-r2f'), type({ fields: [field({ label: 'x'.repeat(31) })] })))
  await deny("R2: a field's label 300,000 characters", () => setDoc(inMoved('cardTypes', 'ct-r2f2'), type({ fields: [field({ label: 'x'.repeat(300000) })] })))
  await deny("R2: a field's label empty", () => setDoc(inMoved('cardTypes', 'ct-r2g'), type({ fields: [field({ label: '' })] })))
  await deny("R2: a field's label not text", () => setDoc(inMoved('cardTypes', 'ct-r2h'), type({ fields: [field({ label: ['Amount'] })] })))
  await deny('R2: a field with no label', () => setDoc(inMoved('cardTypes', 'ct-r2i'), type({ fields: [{ key: 'amount', kind: 'text' }] })))
  await deny("R2: a choice's values as text, not a list", () => setDoc(inMoved('cardTypes', 'ct-r2j'), type({ fields: [field({ kind: 'choice', options: 'a,b' })] })))
  await deny("R2: a choice's values as a map", () => setDoc(inMoved('cardTypes', 'ct-r2k'), type({ fields: [field({ kind: 'choice', options: { a: 1 } })] })))
  await deny('R2: the 24th field bad, the rest good', () => setDoc(inMoved('cardTypes', 'ct-r2m'), type({ fields: [...Array.from({ length: 23 }, (_, i) => field({ key: `f${i}` })), field({ key: 'last', options: 'x' })] })))
  await deny('R2: the 19th of 20 bad', () => setDoc(inMoved('cardTypes', 'ct-r2n'), type({ fields: Array.from({ length: 20 }, (_, i) => field({ key: `f${i}`, ...(i === 18 ? { junk: 1 } : {}) })) })))
  await deny('R2: a bad field slipped in by an update', () => updateDoc(inMoved('cardTypes', 'ct-wide'), { fields: [field({ options: 'x' })], updatedAt: 2 }))
  // A field's kind, where it shows, its key and how many values a choice has are the app's: past the three checks an
  // entry, they would not fit (ownTypes.ts reads an unknown kind as text; clean.ts and ops/cardTypes.ts cut the rest).
  // R3: made once; when and by whom stay.
  await deny("R3: a type's making time changed", () => updateDoc(inMoved('cardTypes', 'ct-wide'), { createdAt: 99, updatedAt: 2 }))
  await deny("R3: a type's maker changed", () => updateDoc(inMoved('cardTypes', 'ct-wide'), { createdBy: 'someone', updatedAt: 2 }))
  await deny("R3: a type's maker taken away", () => updateDoc(inMoved('cardTypes', 'ct-wide'), { createdBy: deleteField(), updatedAt: 2 }))
  await deny('R3: a type made again over one that is there (a second, concurrent create)', () => setDoc(inMoved('cardTypes', 'ct-wide'), type({ createdAt: 2, fields: [field()] })))
  await deny('R3: a type made again over one, by someone else at the same moment', () => setDoc(inMoved('cardTypes', 'ct-wide'), type({ createdBy: bob.uid, fields: [field()] })))
  await allow('R3: a type written back whole as it was (undo)', () => setDoc(inMoved('cardTypes', 'ct-wide'), widest))
  // R5, R6.
  await deny("R5: an own type's card with a status", () => setDoc(inMoved('cards', 'st1'), card('ct-partner', { validation: 'testing' })))
  await deny("R5: an own type's card given a status later", () => updateDoc(inMoved('cards', 'big-0'), { validation: 'testing' }))
  // A judged type (D-538): its cards keep must-haves as a feature does, at most 8; the type says so with `judged`.
  await deny("a type's tone not text", () => setDoc(inMoved('cardTypes', 'ct-tone1'), type({ name: 'Tone', tone: 5 })))
  await deny("a type's icon not text", () => setDoc(inMoved('cardTypes', 'ct-icon1'), type({ name: 'Icon', icon: ['star'] })))
  await allow("an own type judged on must-haves", () => setDoc(inMoved('cardTypes', 'ct-judged'), type({ name: 'Judged', judged: true })))
  await allow("an own type's card with must-haves", () => setDoc(inMoved('cards', 'jc1'), card('ct-partner', { criteria: crit(3) })))
  await deny("an own type's card with 9 must-haves", () => setDoc(inMoved('cards', 'jc2'), card('ct-partner', { criteria: crit(9) })))
  await deny("an own type's card with must-haves not a list", () => setDoc(inMoved('cards', 'jc3'), card('ct-partner', { criteria: 'all' })))
  await deny('R6: a type whose name is only spaces', () => setDoc(inMoved('cardTypes', 'ct-blank'), type({ name: '   ' })))
  await deny('R6: a type renamed to spaces', () => updateDoc(inMoved('cardTypes', 'ct-wide'), { name: ' ', updatedAt: 3 }))
  await deny("R6: a type's plural only spaces", () => setDoc(inMoved('cardTypes', 'ct-blank2'), type({ name: 'Blank', plural: '  ' })))
  await deny("a type's plural past 30", () => setDoc(inMoved('cardTypes', 'ct-blank3'), type({ name: 'Blank', plural: 'x'.repeat(31) })))
  await deny("an own type's card with 25 values", () => setDoc(inMoved('cards', 'vv1'), card('ct-partner', { values: Object.fromEntries(Array.from({ length: 25 }, (_, i) => [`k${i}`, 'v'])) })))

  // Roles on the three new collections: an editor writes, a viewer reads, nobody else does either.
  const rw = 'roles-moved'
  await seed(`workspaces/${rw}`, { name: 'Roles', ownerId: alice.uid, memberIds: [alice.uid, bob.uid, dave.uid], roles: ROLES, createdAt: 1 })
  await seed(`workspaces/${rw}/cardTypes/ct-partner`, { name: 'Partner', tone: 'gold', createdAt: 1 })
  await seed(`workspaces/${rw}/cards/o1`, card('ct-partner'))
  await seed(`workspaces/${rw}/items/i1`, item())
  const inRoles = (who, coll, id) => doc(who.fs, 'workspaces', rw, coll, id)
  const SAMPLES = [
    ['cardTypes', 'ct-partner', 'ct-made', type({ name: 'Made' }), { name: 'Renamed', updatedAt: 2 }],
    ['cards', 'o1', 'o2', card('ct-partner'), { title: 'y', updatedAt: 2 }],
    ['items', 'i1', 'i2', item(), { 'values.name': 'Renamed' }],
  ]
  for (const [coll, id, fresh, data, patch] of SAMPLES) {
    await allow(`roles: a viewer reads ${coll}`, () => getDoc(inRoles(dave, coll, id)))
    await allow(`roles: a viewer lists ${coll}`, () => getDocs(collection(dave.fs, 'workspaces', rw, coll)))
    await deny(`roles: a viewer makes one in ${coll}`, () => setDoc(inRoles(dave, coll, fresh), data))
    await deny(`roles: a viewer changes one in ${coll}`, () => updateDoc(inRoles(dave, coll, id), patch))
    await deny(`roles: a viewer deletes one in ${coll}`, () => deleteDoc(inRoles(dave, coll, id)))
    await deny(`roles: a non-member reads ${coll}`, () => getDoc(inRoles(erin, coll, id)))
    await deny(`roles: a non-member lists ${coll}`, () => getDocs(collection(erin.fs, 'workspaces', rw, coll)))
    await deny(`roles: a non-member makes one in ${coll}`, () => setDoc(inRoles(erin, coll, fresh), data))
    await deny(`roles: a non-member changes one in ${coll}`, () => updateDoc(inRoles(erin, coll, id), patch))
    await deny(`roles: a non-member deletes one in ${coll}`, () => deleteDoc(inRoles(erin, coll, id)))
    await deny(`roles: signed out, reading ${coll}`, () => getDoc(inRoles(anon, coll, id)))
    await deny(`roles: signed out, making one in ${coll}`, () => setDoc(inRoles(anon, coll, fresh), data))
    await allow(`roles: an editor makes one in ${coll}`, () => setDoc(inRoles(bob, coll, fresh), data))
    await allow(`roles: an editor changes one in ${coll}`, () => updateDoc(inRoles(bob, coll, id), patch))
    await allow(`roles: an editor deletes one in ${coll}`, () => deleteDoc(inRoles(bob, coll, fresh)))
  }
}
// ---- The agent on the server (D-434): its runs, chats on the server and kept keys are the functions' to write; each
// person reads only their own. RTDB: a run's live node is the server's, its controls its person's.
{
  await seed(`agentRuns/r1`, { uid: bob.uid, wid, chatId: 'c1', status: 'running' })
  await seed(`agentThreads/${wid}_c1`, { uid: bob.uid, wid, chatId: 'c1', running: 'r1' })
  await seed(`users/${bob.uid}/private/aiKeys`, { openai: { hint: 'sk-…abcd', at: 1 } })
  await allow('a person reads their run', () => getDoc(doc(bob.fs, 'agentRuns', 'r1')))
  await deny("someone else's run", () => getDoc(doc(alice.fs, 'agentRuns', 'r1')))
  await allow('a person lists their runs', () => getDocs(query(collection(bob.fs, 'agentRuns'), where('uid', '==', bob.uid))))
  await deny('listing runs that are not only yours', () => getDocs(collection(bob.fs, 'agentRuns')))
  await deny('a person writes a run', () => setDoc(doc(bob.fs, 'agentRuns', 'r2'), { uid: bob.uid, status: 'done' }))
  await allow('a person reads their chat on the server', () => getDoc(doc(bob.fs, 'agentThreads', `${wid}_c1`)))
  await allow('a chat not on the server yet reads as missing', () => getDoc(doc(bob.fs, 'agentThreads', `${wid}_none`)))
  await deny("someone else's chat on the server", () => getDoc(doc(alice.fs, 'agentThreads', `${wid}_c1`)))
  await deny('a person frees their chat by hand', () => updateDoc(doc(bob.fs, 'agentThreads', `${wid}_c1`), { running: null }))
  await allow('a person reads which keys they keep', () => getDoc(doc(bob.fs, 'users', bob.uid, 'private', 'aiKeys')))
  await deny('or writes it', () => setDoc(doc(bob.fs, 'users', bob.uid, 'private', 'aiKeys'), { openai: { hint: 'sk-…zzzz' } }))
  await deny("someone else's keys", () => getDoc(doc(alice.fs, 'users', bob.uid, 'private', 'aiKeys')))
  await deny('a kept key itself, even its own', () => getDoc(doc(bob.fs, 'aiSecrets', `user_${bob.uid}_openai`)))
  await deny("a run's key", () => getDoc(doc(bob.fs, 'aiSecrets', 'run_r1')))

  await rtSeed(`agentLive/${bob.uid}/r1`, { ev: { '0000000001': '{"type":"step","n":1}' } })
  const ctl = (who, uid, part) => ref(who.rt, `agentCtl/${uid}/r1/${part}`)
  await allow('a person watches their run', () => rtGet(ref(bob.rt, `agentLive/${bob.uid}/r1`)))
  await deny("someone else's run", () => rtGet(ref(alice.rt, `agentLive/${bob.uid}/r1`)))
  await deny('a person writes into their live node', () => rtSet(ref(bob.rt, `agentLive/${bob.uid}/r1/end`), '{}'))
  await allow('a person stops their run', () => rtSet(ctl(bob, bob.uid, 'stop'), true))
  await deny('stop as anything but true', () => rtSet(ctl(bob, bob.uid, 'stop'), 'yes'))
  await deny("someone else stops it", () => rtSet(ctl(alice, bob.uid, 'stop'), true))
  await allow('words for the next step', () => rtSet(ctl(bob, bob.uid, 'words/w1'), { text: 'only the covered stalls', at: serverTimestamp() }))
  await deny('words changed after', () => rtSet(ctl(bob, bob.uid, 'words/w1'), { text: 'something else', at: serverTimestamp() }))
  await deny('words too long', () => rtSet(ctl(bob, bob.uid, 'words/w2'), { text: 'x'.repeat(20001), at: serverTimestamp() }))
  await deny('words with more than their text and time', () => rtSet(ctl(bob, bob.uid, 'words/w3'), { text: 'x', at: serverTimestamp(), as: 'alice' }))
  await allow('where they are', () => rtSet(ctl(bob, bob.uid, 'view'), JSON.stringify({ canvas: 'main' })))
  await allow('that a tab watches', () => rtSet(ctl(bob, bob.uid, 'here'), serverTimestamp()))
  await deny('watching at a time of their own', () => rtSet(ctl(bob, bob.uid, 'here'), 5))
  await allow("a move's answer", () => rtSet(ctl(bob, bob.uid, 'done/m1'), true))
  await allow('stop the job after this step', () => rtSet(ctl(bob, bob.uid, 'after'), true))
  await deny('after as anything but true or false', () => rtSet(ctl(bob, bob.uid, 'after'), 'soon'))
  await deny("a move's answer too long", () => rtSet(ctl(bob, bob.uid, 'done/m2'), 'x'.repeat(301)))
  await deny('anything else there', () => rtSet(ctl(bob, bob.uid, 'other'), 1))
  await deny("someone else reads a run's controls", () => rtGet(ref(alice.rt, `agentCtl/${bob.uid}/r1`)))
}

// ---- The lab's key (D-434): admins by a hand-made doc; signed-in people read only what's public of it.
{
  await seed(`admins/${alice.uid}`, { at: 1 })
  await seed('lab/public', { on: true, hasKey: true, models: ['gpt-6.1-terra'], personCents: 300 })
  await seed('lab/private', { keyHint: 'sk-…lab1', totalCents: 10000, invitedOnly: true })
  await seed(`labPeople/${bob.uid}`, { agreedAt: 1 })
  await seed('labInvites/bob@example.com', { by: alice.uid, at: 1 })
  await seed(`aiMeters/lab_${bob.uid}_2026-11`, { source: 'lab', uid: bob.uid, wid: null, month: '2026-11', spent: 1, reserved: 0 })
  await seed('aiSecrets/_lab', { data: 'x' })
  await allow("anyone signed in reads what's public of the lab's key", () => getDoc(doc(bob.fs, 'lab', 'public')))
  await deny('signed out', () => getDoc(doc(anon.fs, 'lab', 'public')))
  await deny("a person reads the lab key's private settings", () => getDoc(doc(bob.fs, 'lab', 'private')))
  await allow('a lab admin does', () => getDoc(doc(alice.fs, 'lab', 'private')))
  await deny('a lab admin writes them on the client', () => updateDoc(doc(alice.fs, 'lab', 'public'), { personCents: 100000 }))
  await deny('the key itself, even an admin', () => getDoc(doc(alice.fs, 'aiSecrets', '_lab')))
  await allow('an admin reads that they are one', () => getDoc(doc(alice.fs, 'admins', alice.uid)))
  await deny("someone makes themselves an admin", () => setDoc(doc(bob.fs, 'admins', bob.uid), { at: 1 }))
  await deny("someone reads who else is", () => getDoc(doc(bob.fs, 'admins', alice.uid)))
  await allow('a person reads their own standing', () => getDoc(doc(bob.fs, 'labPeople', bob.uid)))
  await deny('or writes it (agreeing goes through a function)', () => setDoc(doc(bob.fs, 'labPeople', bob.uid), { agreedAt: 2, personCents: 999999 }))
  await deny("someone else's", () => getDoc(doc(carol.fs, 'labPeople', bob.uid)))
  await allow('a lab admin reads anyone\'s', () => getDoc(doc(alice.fs, 'labPeople', bob.uid)))
  await deny('the invites, unless an admin', () => getDoc(doc(bob.fs, 'labInvites', 'bob@example.com')))
  await allow('an admin reads them', () => getDoc(doc(alice.fs, 'labInvites', 'bob@example.com')))
  await allow('a person reads their lab meter', () => getDoc(doc(bob.fs, 'aiMeters', `lab_${bob.uid}_2026-11`)))
  await allow('a lab admin reads it', () => getDoc(doc(alice.fs, 'aiMeters', `lab_${bob.uid}_2026-11`)))
  await deny('an owner of a workspace does not', () => getDoc(doc(carol.fs, 'aiMeters', `lab_${bob.uid}_2026-11`)))
  await allow("a lab admin reads the lab's audit entries", () => getDoc(doc(alice.fs, 'audit', '000000000002')))
  await deny('a carried spend, anyone', () => getDoc(doc(alice.fs, 'labGone', 'x')))
  await deny("the lab's alerts sent, anyone", () => getDoc(doc(alice.fs, 'labAlerts', '2026-11')))
}

// ---- A workspace's id and how many are in it (D-537) ----
{
  const mine = { name: 'x', ownerId: bob.uid, memberIds: [bob.uid], roles: { [bob.uid]: 'owner' }, inviteCode: 'X', createdAt: 1 }
  for (const id of ['_lab', `user_${carol.uid}_openai`, 'run_abc', 'a.b', 'a-b']) await deny(`a workspace named ${id.split('_')[0] || id}…`, () => setDoc(doc(bob.fs, 'workspaces', id), mine))
  await allow('one with letters and digits', () => setDoc(doc(bob.fs, 'workspaces', 'Crowd0Crowd0Crowd0Cr'), mine))
  const crowd = (n) => [bob.uid, ...Array.from({ length: n - 1 }, (_, i) => `made${i}`)]
  const of = (n) => ({ memberIds: crowd(n), roles: Object.fromEntries(crowd(n).map((u) => [u, u === bob.uid ? 'owner' : 'editor'])) })
  await deny('201 people in one', () => updateDoc(doc(bob.fs, 'workspaces', 'Crowd0Crowd0Crowd0Cr'), of(201)))
  await allow('200 are fine', () => updateDoc(doc(bob.fs, 'workspaces', 'Crowd0Crowd0Crowd0Cr'), of(200)))
  await deny('a sign-in link is read by no one', () => getDoc(doc(bob.fs, 'signInLinks', 'x')))
}

console.log(`\n${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
