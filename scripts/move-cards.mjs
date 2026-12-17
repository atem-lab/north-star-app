// The move (D-499 phase 2, docs/specs/card-types.md §9 step 2.7): one workspace's six card types, each kept in its own
// collection (`customers/`, `competitors/`…), moved into the one `cards` collection, the same ids, by the move's own
// function (src/model/cardMove.ts). Run by hand, one workspace at a time, with nobody in it:
//
//   node scripts/move-cards.mjs --workspace <wid>              what it would move (the emulators, nothing written)
//   node scripts/move-cards.mjs --workspace <wid> --go         moves it on the emulators
//   node scripts/move-cards.mjs --workspace <wid> --go --live  the real project (the user only, credentials from
//                                                              GOOGLE_APPLICATION_CREDENTIALS; asked for first, D-322)
//   node scripts/move-cards.mjs --all [--go] [--live]          every workspace, one after another, the same steps for
//                                                              each (a moved one: only what's left); one that fails or
//                                                              is gone meanwhile is skipped, and all of them are named
//                                                              at the end
//
// In order: anyone in the workspace (RTDB presence) stops it, nothing written; every old doc read and turned, and the
// turned copy checked to give its doc again, before anything is written (a doc that wouldn't stops it untouched); then
// the workspace's doc says `cardsIn: 'cards'` (the app reads and writes `cards` from then on, step 2.4); then each
// copy and the delete of its old doc go in one batch, the delete only if the old doc is still as it was read
// (`lastUpdateTime`): a doc changed or deleted meanwhile fails its batch whole, and the next pass reads it again. Last,
// the old collections read once more for anything written meanwhile. Run again (or after a stopped run), it moves only
// what's left. A competitor's features go to `items` the same way (step 2.5); a feature's criteria stay on its card.
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
// A batch holds at most this many old docs (each a copy and a delete) and about this many bytes of copies: Firestore
// takes 10 MiB a request; the app's own batches stop at 4 MB (D-369).
const BATCH = 400
const BATCH_BYTES = 4_000_000
// Passes over a workspace before it gives up: each one after the first is for docs changed while the last ran.
const PASSES = 5
// Someone heard from within this long is in the workspace (an away tab's heartbeat may come this late, D-331).
const HERE_MS = 180_000

async function loadMove() {
  const { module } = await runnerImport(`${root}src/model/cardMove.ts`)
  const types = (await runnerImport(`${root}src/model/cardTypes.ts`)).module
  return { ...module, typesInOrder: types.typesInOrder }
}

function same(a, b) {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false
  const ka = Object.keys(a)
  return ka.length === Object.keys(b).length && ka.every((k) => same(a[k], b[k]))
}

// About how many bytes a doc takes in a request.
const sizeOf = (id, data) => Buffer.byteLength(id) + Buffer.byteLength(JSON.stringify(data)) + 64

// Items cut into batches by count and by size.
export function cutBatches(items, size, { max = BATCH, bytes = BATCH_BYTES } = {}) {
  const out = []
  let cur = []
  let used = 0
  for (const it of items) {
    const s = size(it)
    if (cur.length && (cur.length >= max || used + s > bytes)) {
      out.push(cur)
      cur = []
      used = 0
    }
    cur.push(it)
    used += s
  }
  if (cur.length) out.push(cur)
  return out
}

// Who is in a workspace now: RTDB presence (`presence/{wid}/{uid}`, src/data/presence.ts) heard from lately.
export async function peopleIn(rtdb, wid, now = Date.now()) {
  const all = (await rtdb.ref(`presence/${wid}`).get()).val() ?? {}
  return Object.entries(all)
    .filter(([, p]) => typeof p?.ts === 'number' && now - p.ts < HERE_MS)
    .map(([uid, p]) => p.name || uid)
}

// A batch refused because a doc changed under it (its `lastUpdateTime` or its absence no longer true).
const changedMeanwhile = (e) => e?.code === 9 || e?.code === 5 || e?.code === 6 || /FAILED_PRECONDITION|NOT_FOUND|ALREADY_EXISTS/i.test(String(e?.message))

// Moves one workspace (or says what it would move). `log` gets each line. Returns the counts.
// `rtdb`: the Realtime Database, to see who is in it; without it a move (`go`) is refused unless `nobodyCheck: false`.
// For the test: `batch` and `batchBytes` cut smaller, `afterRead(pass)` runs between a pass's reads and its writes,
// `afterBatch(n)` after each batch written.
export async function moveWorkspace(db, wid, opts = {}) {
  const { go = false, log = console.log, rtdb, nobodyCheck = true, batch = BATCH, batchBytes = BATCH_BYTES, afterRead, afterBatch } = opts
  const { toCardsDoc, fromCardsDoc, toItemDoc, fromItemDoc, ITEMS, COMPETITOR_FEATURES, typesInOrder } = await loadMove()
  const ws = db.collection('workspaces').doc(wid)
  const wsSnap = await ws.get()
  if (!wsSnap.exists) throw Object.assign(new Error(`no workspace ${wid}`), { gone: true })
  const counts = { moved: 0, byType: {}, alreadyMoved: wsSnap.data().cardsIn === 'cards' }
  if (counts.alreadyMoved) log(`${wid} already keeps its cards in cards; moving only what's left in the old collections`)

  if (go && nobodyCheck) {
    if (!rtdb) throw new Error(`can't see who is in ${wid} (no Realtime Database); nothing moved`)
    const here = await peopleIn(rtdb, wid)
    if (here.length) throw new Error(`${here.length} in ${wid} now (${here.join(', ')}); nothing moved, run it when nobody is`)
  }

  // Where each old collection goes, how a doc is turned, and how its copy is known to give it back: the six into
  // `cards` (step 2.1), a competitor's features into `items` (step 2.5).
  const sources = [
    ...typesInOrder().map((t) => ({
      coll: t.collection,
      to: 'cards',
      what: t.id,
      turn: (d) => toCardsDoc(t.id, d),
      back: (copy, d) => {
        const b = fromCardsDoc(copy)
        return b.type === t.id && same(b.doc, d)
      },
    })),
    { coll: COMPETITOR_FEATURES, to: ITEMS, what: 'competitorFeature', turn: toItemDoc, back: (copy, d) => same(fromItemDoc(copy), d) },
  ]

  let passes = 0
  // One pass: read what's left, check all of it, then (going) copy and delete batch by batch. Gives back how many docs it
  // found and how many it moved; a batch refused because one of its docs changed meanwhile is left for the next pass.
  const pass = async () => {
    passes++
    const found = []
    for (const from of sources) {
      const snap = await ws.collection(from.coll).get()
      for (const d of snap.docs) {
        const data = d.data()
        found.push({ from, id: d.id, data, copy: from.turn(data), ref: d.ref, read: d.updateTime, to: ws.collection(from.to).doc(d.id) })
      }
    }
    if (!found.length) return { found: 0, moved: 0 }
    // Every copy gives its doc again, checked before anything is written: one that wouldn't stops it untouched.
    for (const f of found)
      if (!f.from.back(f.copy, f.data)) throw new Error(`${f.from.coll}/${f.id} wouldn't read back the same from ${f.from.to}; nothing moved`)
    // A copy already there that isn't this doc's: stop, nothing is touched. One that is (a stopped run's) stays, and
    // only the old doc goes.
    const there = await db.getAll(...found.map((f) => f.to))
    for (const [i, s] of there.entries()) {
      if (s.exists && !same(s.data(), found[i].copy)) throw new Error(`${found[i].from.to}/${found[i].id} holds something else; nothing moved`)
      found[i].there = s.exists
    }
    if (!go) {
      for (const f of found) counts.byType[f.from.what] = (counts.byType[f.from.what] ?? 0) + 1
      return { found: found.length, moved: 0 }
    }
    await afterRead?.(passes)
    if (!counts.alreadyMoved && !counts.flipped) {
      // The workspace reads `cards` before any old doc goes, so nothing is ever missing from what it shows.
      await ws.update({ cardsIn: 'cards' })
      counts.flipped = true
    }
    let moved = 0
    for (const part of cutBatches(found, (f) => sizeOf(f.id, f.copy), { max: batch, bytes: batchBytes })) {
      const b = db.batch()
      for (const f of part) {
        // The copy made only where none was (kept where a stopped run left the same one); the old doc deleted only as
        // it was read.
        if (!f.there) b.create(f.to, f.copy)
        b.delete(f.ref, { lastUpdateTime: f.read })
      }
      try {
        await b.commit()
      } catch (e) {
        if (!changedMeanwhile(e)) throw e
        continue
      }
      moved += part.length
      for (const f of part) counts.byType[f.from.what] = (counts.byType[f.from.what] ?? 0) + 1
      await afterBatch?.(moved)
    }
    counts.moved += moved
    return { found: found.length, moved }
  }

  const first = await pass()
  log(`${go ? 'moved' : 'would move'} ${go ? first.moved : first.found} docs: ${JSON.stringify(counts.byType)}`)
  if (!go) return counts
  if (!counts.alreadyMoved && !counts.flipped) {
    await ws.update({ cardsIn: 'cards' })
    counts.flipped = true
  }
  // Docs changed while a batch was on its way, and anything written to the old collections meanwhile: read again.
  for (let last = first; last.found; ) {
    if (passes >= PASSES) throw new Error(`${wid}: docs still changing after ${PASSES} passes; ${counts.moved} moved, run it again`)
    last = await pass()
    if (last.moved) log(`moved ${last.moved} written meanwhile`)
  }
  log(`${wid} keeps its cards in cards and its feature rows in items`)
  return counts
}

// Every workspace named, one after another: one gone meanwhile is skipped, one that fails is named and the rest go on.
export async function moveAll(db, ids, opts = {}) {
  const { log = console.log } = opts
  const failed = []
  const gone = []
  for (const [i, id] of ids.entries()) {
    log(`\n[${i + 1}/${ids.length}] ${id}`)
    try {
      await moveWorkspace(db, id, opts)
    } catch (e) {
      if (e?.gone) {
        gone.push(id)
        log(`${id} is gone; skipped`)
        continue
      }
      failed.push({ id, why: e instanceof Error ? e.message : String(e) })
      log(`${id} failed: ${failed.at(-1).why}`)
    }
  }
  const named = (list) => (list.length ? ` (${list.join(', ')})` : '')
  log(`\n${ids.length - failed.length - gone.length} done, ${gone.length} gone${named(gone)}, ${failed.length} failed${named(failed.map((f) => f.id))}`)
  return { failed, gone }
}

// Where it writes: the real project only with `live`, and then no emulator host left in `env` can send it elsewhere.
export function targetOf(live, env = process.env) {
  const project = live ? 'north-star-db' : 'demo-north-star'
  if (live) {
    delete env.FIRESTORE_EMULATOR_HOST
    delete env.FIREBASE_DATABASE_EMULATOR_HOST
  } else {
    env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'
    env.FIREBASE_DATABASE_EMULATOR_HOST ??= '127.0.0.1:9010'
  }
  const databaseURL = live
    ? `https://${project}-default-rtdb.europe-west1.firebasedatabase.app`
    : `http://${env.FIREBASE_DATABASE_EMULATOR_HOST}?ns=${project}-default-rtdb`
  const firestore = live ? 'firestore.googleapis.com' : env.FIRESTORE_EMULATOR_HOST
  return { project, databaseURL, firestore, said: `project ${project}${live ? ' (LIVE)' : ''}, Firestore ${firestore}, RTDB ${databaseURL}` }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const argv = process.argv.slice(2)
  const arg = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined)
  const wid = arg('--workspace')
  const all = argv.includes('--all')
  const live = argv.includes('--live')
  if (!wid === !all) {
    console.error('usage: node scripts/move-cards.mjs (--workspace <wid> | --all) [--go] [--live]')
    process.exit(2)
  }
  const target = targetOf(live)
  console.log(target.said)
  const require = createRequire(`${root}functions/package.json`)
  const { initializeApp } = require('firebase-admin/app')
  const { getFirestore } = require('firebase-admin/firestore')
  const { getDatabase } = require('firebase-admin/database')
  initializeApp({ projectId: target.project, databaseURL: target.databaseURL })
  try {
    const db = getFirestore()
    const opts = { go: argv.includes('--go'), rtdb: getDatabase() }
    if (wid) await moveWorkspace(db, wid, opts)
    else {
      // Every workspace: one already moved may still hold what a later step moves (its feature rows, step 2.5).
      const ids = (await db.collection('workspaces').get()).docs.map((d) => d.id)
      console.log(`${ids.length} workspaces`)
      const { failed } = await moveAll(db, ids, opts)
      process.exit(failed.length ? 1 : 0)
    }
    process.exit(0)
  } catch (e) {
    console.error(e instanceof Error ? e.message : e)
    process.exit(1)
  }
}
