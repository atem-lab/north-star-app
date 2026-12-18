// The move (D-515, docs/specs/media.md §8b M1.1): every piece stored `kind: 'document'` becomes `kind: 'media'`, the
// one piece for one document. Nothing else on the piece changes, its id neither. The app reads both meanwhile
// (`kindOfPiece`), so nobody has to leave the workspace. Run by hand:
//
//   node scripts/move-media.mjs                 what it would move, on the emulators (nothing written)
//   node scripts/move-media.mjs --go            moves it on the emulators
//   node scripts/move-media.mjs --go --live     the real project (the user only, credentials from
//                                               GOOGLE_APPLICATION_CREDENTIALS; asked for first, D-322)
//
// Each piece is turned only if it is still as it was read (`lastUpdateTime`); one changed meanwhile is read again on
// the next pass. Run again, it moves only what's left. Once it says 0 left on the live project, the rules may refuse
// `document` (§8b's last step) and this script goes.
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const PASSES = 5
// A batch's writes: far under Firestore's own cap.
const BATCH = 400

// One pass over every workspace: the `document` pieces left, turned where `go`.
async function pass(db, go) {
  const left = []
  for (const ws of (await db.collection('workspaces').get()).docs) {
    const snap = await ws.ref.collection('pieces').where('kind', '==', 'document').get()
    for (const d of snap.docs) left.push(d)
  }
  if (!go || !left.length) return { left: left.length, moved: 0, changed: 0 }
  let moved = 0
  let changed = 0
  for (let i = 0; i < left.length; i += BATCH) {
    // One by one inside a batch would fail the batch whole on one changed piece: each piece gets its own write here,
    // sent together, so one changed meanwhile fails alone.
    const results = await Promise.allSettled(
      left.slice(i, i + BATCH).map((d) => d.ref.update({ kind: 'media' }, { lastUpdateTime: d.updateTime })),
    )
    for (const r of results) r.status === 'fulfilled' ? moved++ : changed++
  }
  return { left: left.length, moved, changed }
}

export async function moveMedia(db, { go = false, log = console.log } = {}) {
  for (let n = 1; n <= PASSES; n++) {
    const { left, moved, changed } = await pass(db, go)
    log(`pass ${n}: ${left} document piece${left === 1 ? '' : 's'} left${go ? `, ${moved} moved, ${changed} changed meanwhile` : ''}`)
    if (!go || !left || !changed) return { left: go ? changed : left }
  }
  return { left: (await pass(db, false)).left }
}

// Where it writes: the real project only with `live`, and then no emulator host left in `env` can send it elsewhere.
function targetOf(live, env = process.env) {
  const project = live ? 'north-star-db' : 'demo-north-star'
  if (live) delete env.FIRESTORE_EMULATOR_HOST
  else env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'
  return { project, said: `project ${project}${live ? ' (LIVE)' : ''}, Firestore ${live ? 'firestore.googleapis.com' : env.FIRESTORE_EMULATOR_HOST}` }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const argv = process.argv.slice(2)
  const target = targetOf(argv.includes('--live'))
  console.log(target.said)
  const require = createRequire(`${root}functions/package.json`)
  const { initializeApp } = require('firebase-admin/app')
  const { getFirestore } = require('firebase-admin/firestore')
  initializeApp({ projectId: target.project })
  try {
    const { left } = await moveMedia(getFirestore(), { go: argv.includes('--go') })
    process.exit(argv.includes('--go') && left ? 1 : 0)
  } catch (e) {
    console.error(e instanceof Error ? e.message : e)
    process.exit(1)
  }
}
