// The move script (scripts/move-cards.mjs, card-types.md §9 step 2.7) on the Firestore emulator:
//   npm run test:move   (firebase emulators:exec … "node tests/move-cards.emu.mjs")
// A fixture workspace seeded in the six's own collections, moved, read back by the app's own fromDocs: the same cards;
// run again, nothing; a straggler written to an old collection after, moved; a clash in `cards`, refused untouched.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'
import { moveWorkspace } from '../scripts/move-cards.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const require = createRequire(`${root}functions/package.json`)
const { initializeApp } = require('firebase-admin/app')
const { getFirestore } = require('firebase-admin/firestore')
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'
initializeApp({ projectId: 'demo-north-star' })
const db = getFirestore()

const { fixtureDocs } = (await runnerImport(`${root}tests/unit/fixtures/ws.ts`)).module
const { fromDocs, WS_COLLECTIONS } = (await runnerImport(`${root}src/model/fromDocs.ts`)).module

const quiet = () => {}
let n = 0
const ok = (what) => console.log(`  ok ${++n} ${what}`)

async function seed(wid) {
  const ws = db.collection('workspaces').doc(wid)
  await ws.set({ name: 'Move', ownerId: 'u', memberIds: ['u'], roles: { u: 'owner' }, inviteCode: 'MOVE0001', createdAt: 1 })
  const docs = fixtureDocs()
  const batch = db.batch()
  for (const c of WS_COLLECTIONS) for (const { id, ...d } of docs[c] ?? []) batch.set(ws.collection(c).doc(id), d)
  await batch.commit()
  return docs
}

async function read(wid) {
  const ws = db.collection('workspaces').doc(wid)
  const docs = {}
  for (const c of WS_COLLECTIONS) docs[c] = (await ws.collection(c).get()).docs.map((d) => ({ ...d.data(), id: d.id })).sort((a, b) => (a.id < b.id ? -1 : 1))
  return docs
}

const cardsOf = (docs) => [...fromDocs(docs).cards].sort((a, b) => (a.id < b.id ? -1 : 1))
const SIX = ['customers', 'problems', 'competitors', 'ideas', 'features', 'packages']
const rowsOf = (docs) => [...fromDocs(docs).competitorFeatures].sort((a, b) => (a.id < b.id ? -1 : 1))

{
  const wid = 'move-1'
  const docs = await seed(wid)
  const before = cardsOf(await read(wid))
  assert.deepEqual(before, cardsOf(docs))

  const dry = await moveWorkspace(db, wid, { log: quiet })
  assert.equal(dry.moved, 0)
  assert.ok(Object.values(dry.byType).reduce((a, b) => a + b, 0) > 5)
  assert.equal((await db.doc(`workspaces/${wid}`).get()).data().cardsIn, undefined)
  assert.equal((await db.collection(`workspaces/${wid}/cards`).get()).size, (docs.cards ?? []).length)
  ok('a dry run writes nothing')

  const rowsBefore = rowsOf(await read(wid))
  assert.ok(rowsBefore.length > 0)
  const went = await moveWorkspace(db, wid, { go: true, log: quiet })
  const after = await read(wid)
  for (const c of [...SIX, 'competitorFeatures']) assert.equal(after[c].length, 0, `${c} emptied`)
  assert.equal((await db.doc(`workspaces/${wid}`).get()).data().cardsIn, 'cards')
  assert.equal(went.moved, before.length + rowsBefore.length)
  assert.deepEqual(cardsOf(after), before)
  assert.deepEqual(rowsOf(after), rowsBefore)
  assert.equal(after.items.length, rowsBefore.length)
  ok(`moved ${went.moved} docs, cards and a competitor's features read back the same by fromDocs, the old collections empty, the workspace marked`)

  const again = await moveWorkspace(db, wid, { go: true, log: quiet })
  assert.equal(again.moved, 0)
  assert.ok(again.alreadyMoved)
  ok('run again, nothing moves')

  await db.doc(`workspaces/${wid}/ideas/late0000000000000001`).set({ title: 'Late', pieceId: 'p', x: 1, y: 2, createdAt: 1, updatedAt: 1 })
  const late = await moveWorkspace(db, wid, { go: true, log: quiet })
  assert.equal(late.moved, 1)
  assert.deepEqual((await db.doc(`workspaces/${wid}/cards/late0000000000000001`).get()).data(), { type: 'idea', title: 'Late', pieceId: 'p', x: 1, y: 2, createdAt: 1, updatedAt: 1 })
  ok('a straggler in an old collection is moved by the next run')
}

{
  // A workspace moved before step 2.5: its cards already in `cards`, its feature rows still apart; the next run moves
  // only the rows.
  const wid = 'move-early'
  const docs = await seed(wid)
  const { toCardsDoc } = (await runnerImport(`${root}src/model/cardMove.ts`)).module
  const { TYPE_OF_COLLECTION } = (await runnerImport(`${root}src/model/fromDocs.ts`)).module
  const batch = db.batch()
  for (const c of SIX) for (const { id, ...d } of docs[c] ?? []) {
    batch.set(db.doc(`workspaces/${wid}/cards/${id}`), toCardsDoc(TYPE_OF_COLLECTION[c], d))
    batch.delete(db.doc(`workspaces/${wid}/${c}/${id}`))
  }
  batch.update(db.doc(`workspaces/${wid}`), { cardsIn: 'cards' })
  await batch.commit()
  const before = await read(wid)
  const went = await moveWorkspace(db, wid, { go: true, log: quiet })
  const after = await read(wid)
  assert.equal(went.moved, (docs.competitorFeatures ?? []).length)
  assert.deepEqual(Object.keys(went.byType), ['competitorFeature'])
  assert.equal(after.competitorFeatures.length, 0)
  assert.deepEqual(rowsOf(after), rowsOf(before))
  assert.deepEqual(cardsOf(after), cardsOf(before))
  ok('a workspace moved before step 2.5 gets only its feature rows moved')
  await db.recursiveDelete(db.doc(`workspaces/${wid}`))
}

{
  const wid = 'move-2'
  await seed(wid)
  const id = (await db.collection(`workspaces/${wid}/customers`).limit(1).get()).docs[0].id
  await db.doc(`workspaces/${wid}/cards/${id}`).set({ type: 'ct-x', title: 'Something else', x: 0, y: 0 })
  const before = await read(wid)
  await assert.rejects(() => moveWorkspace(db, wid, { go: true, log: quiet }), /holds something else/)
  assert.deepEqual(await read(wid), before)
  assert.equal((await db.doc(`workspaces/${wid}`).get()).data().cardsIn, undefined)
  ok('a clash in cards stops it before anything is written')
}

{
  // `--all`: every workspace not moved yet, through the command line as it will be run; the one with a clash taken away first.
  await db.recursiveDelete(db.doc('workspaces/move-2'))
  for (const wid of ['move-3', 'move-4']) await seed(wid)
  const out = execFileSync('node', [`${root}scripts/move-cards.mjs`, '--all', '--go'], { env: process.env, encoding: 'utf8' })
  assert.match(out, /3 workspaces/)
  for (const wid of ['move-3', 'move-4']) {
    assert.equal((await db.doc(`workspaces/${wid}`).get()).data().cardsIn, 'cards')
    for (const c of SIX) assert.equal((await db.collection(`workspaces/${wid}/${c}`).get()).size, 0)
  }
  ok('--all moves every workspace not moved yet, one after another')
}

console.log(`move-cards: ${n} ok`)
process.exit(0)
