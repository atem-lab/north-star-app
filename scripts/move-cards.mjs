// The move (D-499 phase 2, docs/specs/card-types.md §9 step 2.7): one workspace's six card types, each kept in its own
// collection (`customers/`, `competitors/`…), moved into the one `cards` collection, the same ids, by the move's own
// function (src/model/cardMove.ts). Run by hand, one workspace at a time, with nobody in it:
//
//   node scripts/move-cards.mjs --workspace <wid>              what it would move (the emulators, nothing written)
//   node scripts/move-cards.mjs --workspace <wid> --go         moves it on the emulators
//   node scripts/move-cards.mjs --workspace <wid> --go --live  the real project (the user only, credentials from
//                                                              GOOGLE_APPLICATION_CREDENTIALS; asked for first, D-322)
//   node scripts/move-cards.mjs --all [--go] [--live]          every workspace not moved yet, one after another, the
//                                                              same steps for each; it stops at the first that fails
//
// In order: every doc copied to `cards/{id}`, every copy read back and checked to give its doc again, the old docs
// deleted, then the workspace's doc says `cardsIn: 'cards'` (the app writes to `cards` from then on, step 2.4), then
// the old collections read once more for anything written meanwhile. Run again, it moves only what's left. A list
// on a card (a competitor's features, a feature's criteria) stays where it is until step 2.5.
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const BATCH = 400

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

async function inBatches(db, items, fn) {
  for (let i = 0; i < items.length; i += BATCH) {
    const batch = db.batch()
    for (const it of items.slice(i, i + BATCH)) fn(batch, it)
    await batch.commit()
  }
}

// Moves one workspace (or says what it would move). `log` gets each line. Returns the counts.
export async function moveWorkspace(db, wid, { go = false, log = console.log } = {}) {
  const { toCardsDoc, fromCardsDoc, typesInOrder } = await loadMove()
  const ws = db.collection('workspaces').doc(wid)
  const wsSnap = await ws.get()
  if (!wsSnap.exists) throw new Error(`no workspace ${wid}`)
  const counts = { moved: 0, byType: {}, alreadyMoved: wsSnap.data().cardsIn === 'cards' }
  if (counts.alreadyMoved) log(`${wid} already keeps its cards in cards; moving only what's left in the old collections`)

  const pass = async () => {
    const found = []
    for (const t of typesInOrder()) {
      const snap = await ws.collection(t.collection).get()
      for (const d of snap.docs) found.push({ type: t.id, coll: t.collection, id: d.id, data: d.data(), ref: d.ref })
    }
    if (!found.length) return 0
    // A copy already there that isn't this doc's: stop, nothing is touched.
    const there = await db.getAll(...found.map((f) => ws.collection('cards').doc(f.id)))
    for (const [i, s] of there.entries())
      if (s.exists && !same(s.data(), toCardsDoc(found[i].type, found[i].data))) throw new Error(`cards/${found[i].id} holds something else; nothing moved`)
    for (const f of found) counts.byType[f.type] = (counts.byType[f.type] ?? 0) + 1
    if (!go) return found.length
    await inBatches(db, found, (b, f) => b.set(ws.collection('cards').doc(f.id), toCardsDoc(f.type, f.data)))
    // Every copy read back gives its doc again before anything is deleted.
    const copies = await db.getAll(...found.map((f) => ws.collection('cards').doc(f.id)))
    for (const [i, s] of copies.entries()) {
      const back = s.exists ? fromCardsDoc(s.data()) : null
      if (!back || back.type !== found[i].type || !same(back.doc, found[i].data)) throw new Error(`cards/${found[i].id} doesn't read back as ${found[i].coll}/${found[i].id}; the old docs are kept`)
    }
    await inBatches(db, found, (b, f) => b.delete(f.ref))
    counts.moved += found.length
    return found.length
  }

  const first = await pass()
  log(`${go ? 'moved' : 'would move'} ${first} cards: ${JSON.stringify(counts.byType)}`)
  if (!go) return counts
  if (!counts.alreadyMoved) await ws.update({ cardsIn: 'cards' })
  // Anything written to the old collections while it ran.
  const late = await pass()
  if (late) log(`moved ${late} written meanwhile`)
  log(`${wid} keeps its cards in cards`)
  return counts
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
  if (!live) process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'
  const require = createRequire(`${root}functions/package.json`)
  const { initializeApp } = require('firebase-admin/app')
  const { getFirestore } = require('firebase-admin/firestore')
  initializeApp({ projectId: live ? 'north-star-db' : 'demo-north-star' })
  try {
    const db = getFirestore()
    const go = argv.includes('--go')
    if (wid) await moveWorkspace(db, wid, { go })
    else {
      const left = (await db.collection('workspaces').get()).docs.filter((d) => d.get('cardsIn') !== 'cards').map((d) => d.id)
      console.log(`${left.length} workspaces not moved yet`)
      for (const [i, id] of left.entries()) {
        console.log(`\n[${i + 1}/${left.length}] ${id}`)
        await moveWorkspace(db, id, { go })
      }
    }
    process.exit(0)
  } catch (e) {
    console.error(e instanceof Error ? e.message : e)
    process.exit(1)
  }
}
