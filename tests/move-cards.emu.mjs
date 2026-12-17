// The move script (scripts/move-cards.mjs, card-types.md §9 step 2.7) on the Firestore emulator:
//   npm run test:move   (firebase emulators:exec … "node tests/move-cards.emu.mjs")
// A fixture workspace seeded in the six's own collections, moved, read back by the app's own fromDocs: the same cards;
// run again, nothing; a straggler written to an old collection after, moved; a clash in `cards`, refused untouched;
// a doc edited or deleted while it runs, kept as it ended; a run stopped half way, finished by the next with no card
// twice; a doc that wouldn't read back, refused before anything is written; someone in the workspace (RTDB presence),
// refused; `--all` past a workspace that fails or is gone. Needs the Firestore and Realtime Database emulators.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'
import { cutBatches, moveAll, moveWorkspace, targetOf } from '../scripts/move-cards.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const require = createRequire(`${root}functions/package.json`)
const { initializeApp } = require('firebase-admin/app')
const { getFirestore } = require('firebase-admin/firestore')
const { getDatabase } = require('firebase-admin/database')
const target = targetOf(false)
initializeApp({ projectId: target.project, databaseURL: target.databaseURL })
const db = getFirestore()
const rtdb = getDatabase()

const { fixtureDocs } = (await runnerImport(`${root}tests/unit/fixtures/ws.ts`)).module
const { fromDocs, WS_COLLECTIONS } = (await runnerImport(`${root}src/model/fromDocs.ts`)).module

const quiet = () => {}
const GO = { go: true, log: quiet, rtdb }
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
  const went = await moveWorkspace(db, wid, GO)
  const after = await read(wid)
  for (const c of [...SIX, 'competitorFeatures']) assert.equal(after[c].length, 0, `${c} emptied`)
  assert.equal((await db.doc(`workspaces/${wid}`).get()).data().cardsIn, 'cards')
  assert.equal(went.moved, before.length + rowsBefore.length)
  assert.deepEqual(cardsOf(after), before)
  assert.deepEqual(rowsOf(after), rowsBefore)
  assert.equal(after.items.length, rowsBefore.length)
  ok(`moved ${went.moved} docs, cards and a competitor's features read back the same by fromDocs, the old collections empty, the workspace marked`)

  const again = await moveWorkspace(db, wid, GO)
  assert.equal(again.moved, 0)
  assert.ok(again.alreadyMoved)
  ok('run again, nothing moves')

  await db.doc(`workspaces/${wid}/ideas/late0000000000000001`).set({ title: 'Late', pieceId: 'p', x: 1, y: 2, createdAt: 1, updatedAt: 1 })
  const late = await moveWorkspace(db, wid, GO)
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
  const went = await moveWorkspace(db, wid, GO)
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
  await assert.rejects(() => moveWorkspace(db, wid, GO), /holds something else/)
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
  assert.match(out, /project demo-north-star, Firestore 127\.0\.0\.1:8080/)
  for (const wid of ['move-3', 'move-4']) {
    assert.equal((await db.doc(`workspaces/${wid}`).get()).data().cardsIn, 'cards')
    for (const c of SIX) assert.equal((await db.collection(`workspaces/${wid}/${c}`).get()).size, 0)
  }
  ok('--all moves every workspace not moved yet, one after another')
}

const ids = async (wid, coll) => (await db.collection(`workspaces/${wid}/${coll}`).get()).docs.map((d) => d.id)
// No card both in `cards` and in an old collection, no feature row both in `items` and apart.
async function noneTwice(wid) {
  const inCards = new Set(await ids(wid, 'cards'))
  const inItems = new Set(await ids(wid, 'items'))
  for (const c of SIX) for (const id of await ids(wid, c)) assert.ok(!inCards.has(id), `${c}/${id} also in cards`)
  for (const id of await ids(wid, 'competitorFeatures')) assert.ok(!inItems.has(id), `competitorFeatures/${id} also in items`)
}

{
  // M1: a doc edited and another deleted between the move's read and its write: the edit lands in `cards`, the deleted
  // one stays deleted. Small batches, so the batches it doesn't touch go through.
  const wid = 'move-edit'
  const docs = await seed(wid)
  const idea = docs.ideas[0].id
  const gone = docs.customers[0].id
  let flippedFirst = null
  const went = await moveWorkspace(db, wid, {
    ...GO,
    batch: 2,
    afterRead: async (pass) => {
      if (pass !== 1) return
      await db.doc(`workspaces/${wid}/ideas/${idea}`).update({ title: 'Edited meanwhile', updatedAt: 2 })
      await db.doc(`workspaces/${wid}/customers/${gone}`).delete()
    },
    // M3: the workspace says `cards` before the first old doc goes.
    afterBatch: async () => {
      flippedFirst ??= (await db.doc(`workspaces/${wid}`).get()).data().cardsIn === 'cards'
    },
  })
  const after = await read(wid)
  for (const c of [...SIX, 'competitorFeatures']) assert.equal(after[c].length, 0, `${c} emptied`)
  assert.equal((await db.doc(`workspaces/${wid}/cards/${idea}`).get()).data().title, 'Edited meanwhile')
  assert.equal((await db.doc(`workspaces/${wid}/cards/${gone}`).get()).exists, false)
  assert.equal(flippedFirst, true)
  const want = cardsOf(docs).filter((c) => c.id !== gone).map((c) => (c.id === idea ? { ...c, title: 'Edited meanwhile', updatedAt: 2 } : c))
  assert.deepEqual(cardsOf(after), want)
  assert.ok(went.moved > 0)
  ok('a doc edited while it runs moves as edited, one deleted stays deleted, the workspace marked before any doc goes')
  await db.recursiveDelete(db.doc(`workspaces/${wid}`))
}

{
  // M2: a run stopped half way (after its first batch): no card twice, the next run finishes it.
  const wid = 'move-stop'
  const docs = await seed(wid)
  const before = cardsOf(await read(wid))
  await assert.rejects(
    () => moveWorkspace(db, wid, { ...GO, batch: 3, afterBatch: () => { throw new Error('stopped') } }),
    /stopped/,
  )
  await noneTwice(wid)
  assert.ok((await ids(wid, 'cards')).length > (docs.cards ?? []).length)
  assert.equal((await db.doc(`workspaces/${wid}`).get()).data().cardsIn, 'cards')
  await moveWorkspace(db, wid, GO)
  await noneTwice(wid)
  const after = await read(wid)
  for (const c of [...SIX, 'competitorFeatures']) assert.equal(after[c].length, 0, `${c} emptied`)
  assert.deepEqual(cardsOf(after), before)
  ok('a run stopped half way leaves no card twice, and the next run finishes it')
  await db.recursiveDelete(db.doc(`workspaces/${wid}`))
}

{
  // A run of the old script stopped between its copies and its deletes: every copy there, every old doc too. The next
  // run keeps the copies and deletes the old docs.
  const wid = 'move-old-stop'
  const docs = await seed(wid)
  const { toCardsDoc } = (await runnerImport(`${root}src/model/cardMove.ts`)).module
  const { TYPE_OF_COLLECTION } = (await runnerImport(`${root}src/model/fromDocs.ts`)).module
  const batch = db.batch()
  for (const c of SIX) for (const { id, ...d } of docs[c] ?? []) batch.set(db.doc(`workspaces/${wid}/cards/${id}`), toCardsDoc(TYPE_OF_COLLECTION[c], d))
  await batch.commit()
  const before = cardsOf(docs)
  await moveWorkspace(db, wid, GO)
  await noneTwice(wid)
  assert.deepEqual(cardsOf(await read(wid)), before)
  ok('after an old run stopped between copying and deleting, the next run deletes the old docs and keeps the copies')
  await db.recursiveDelete(db.doc(`workspaces/${wid}`))
}

{
  // M2: a doc whose copy wouldn't give it back (a field its type doesn't name) stops the move before anything is written.
  const wid = 'move-odd'
  const docs = await seed(wid)
  await db.doc(`workspaces/${wid}/ideas/${docs.ideas[0].id}`).update({ legacy: 'x' })
  const before = await read(wid)
  await assert.rejects(() => moveWorkspace(db, wid, GO), /wouldn't read back/)
  assert.deepEqual(await read(wid), before)
  assert.equal((await db.doc(`workspaces/${wid}`).get()).data().cardsIn, undefined)
  ok('a doc that would not read back stops it before anything is written')
  await db.recursiveDelete(db.doc(`workspaces/${wid}`))
}

{
  // M1: someone in the workspace (RTDB presence heard from lately) stops it; someone long gone doesn't.
  const wid = 'move-here'
  await seed(wid)
  const before = await read(wid)
  await rtdb.ref(`presence/${wid}/u`).set({ name: 'Ada', color: '#00ffff', view: 'canvas', ts: Date.now() })
  await assert.rejects(() => moveWorkspace(db, wid, GO), /1 in move-here now \(Ada\)/)
  await assert.rejects(() => moveWorkspace(db, wid, { go: true, log: quiet }), /can't see who is in/)
  assert.deepEqual(await read(wid), before)
  assert.equal((await db.doc(`workspaces/${wid}`).get()).data().cardsIn, undefined)
  await rtdb.ref(`presence/${wid}/u/ts`).set(Date.now() - 10 * 60_000)
  const went = await moveWorkspace(db, wid, GO)
  assert.ok(went.moved > 0)
  ok('someone in the workspace stops it untouched; someone gone ten minutes ago does not')
  await rtdb.ref(`presence/${wid}`).remove()
  await db.recursiveDelete(db.doc(`workspaces/${wid}`))
}

{
  // M6: `--all` past a workspace gone meanwhile and one that fails: the rest moved, both named at the end.
  for (const wid of ['move-5', 'move-bad']) await seed(wid)
  const id = (await db.collection('workspaces/move-bad/customers').limit(1).get()).docs[0].id
  await db.doc(`workspaces/move-bad/cards/${id}`).set({ type: 'ct-x', title: 'Something else', x: 0, y: 0 })
  const lines = []
  const { failed, gone } = await moveAll(db, ['move-gone', 'move-bad', 'move-5'], { ...GO, log: (l) => lines.push(l) })
  assert.deepEqual(gone, ['move-gone'])
  assert.deepEqual(failed.map((f) => f.id), ['move-bad'])
  assert.match(failed[0].why, /holds something else/)
  assert.equal((await db.doc('workspaces/move-5').get()).data().cardsIn, 'cards')
  assert.match(lines.at(-1), /1 done, 1 gone \(move-gone\), 1 failed \(move-bad\)/)
  ok('--all skips a workspace gone meanwhile, goes on past one that fails, and names both')
  for (const wid of ['move-5', 'move-bad']) await db.recursiveDelete(db.doc(`workspaces/${wid}`))
}

{
  // M4: batches cut by size as well as count.
  const items = Array.from({ length: 10 }, (_, i) => ({ i, size: i === 3 ? 900 : 100 }))
  const cut = cutBatches(items, (x) => x.size, { max: 4, bytes: 1000 })
  assert.deepEqual(cut.map((b) => b.map((x) => x.i)), [[0, 1, 2], [3, 4], [5, 6, 7, 8], [9]])
  assert.deepEqual(cutBatches([{ size: 5000 }], (x) => x.size, { bytes: 1000 }).length, 1)
  ok('batches are cut by size as well as by count')
}

{
  // M5: `--live` takes every emulator host out of the environment, so it can only reach the real project, and says where.
  const env = { FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080', FIREBASE_DATABASE_EMULATOR_HOST: '127.0.0.1:9010' }
  const live = targetOf(true, env)
  assert.deepEqual(env, {})
  assert.equal(live.project, 'north-star-db')
  assert.match(live.said, /north-star-db \(LIVE\), Firestore firestore\.googleapis\.com/)
  const emu = targetOf(false, {})
  assert.equal(emu.project, 'demo-north-star')
  assert.match(emu.databaseURL, /127\.0\.0\.1:9010\?ns=demo-north-star-default-rtdb/)
  ok('--live clears the emulator hosts and names the real project')
}

console.log(`move-cards: ${n} ok`)
process.exit(0)
