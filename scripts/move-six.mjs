// The move (D-538 phase 4 step 5, docs/specs/founder-bundle.md §8): what the app still reads two ways until every
// workspace keeps it the new way, written the new way. Per workspace:
//   - one that tests an idea (its use cases, model/uses.ts) gets Test an idea's record (`bundles/founder`) and the
//     six as its own types (`cardTypes/{customer…}`), as installing it writes them (ops/appTypes.ts); one that doesn't
//     but has cards of some of the six gets those types only, so no card is left without its type;
//   - a tested card's status kept on top (`validation`) goes into its `values`, the top one taken away;
//   - a competitor's row matched by an old comparison doc (`competitorFeatureId`) says its match itself (`ours`), and
//     the comparison's goes (its scores stay).
// Run by hand, with nobody in the workspace (RTDB presence):
//
//   node scripts/move-six.mjs --workspace <wid>                 what it would write (the emulators, nothing written)
//   node scripts/move-six.mjs --workspace <wid> --go            writes it on the emulators
//   node scripts/move-six.mjs --all [--go] [--live]             every workspace, one after another; one that fails or is
//                                                                gone is named at the end and the rest go on
//   node scripts/move-six.mjs --back <journal> [--live]         undoes a run: each doc it wrote put back as it was, if it
//                                                                is still as the run left it (else named, untouched)
//
// `--live` is the real project (credentials from GOOGLE_APPLICATION_CREDENTIALS; asked for first, D-322). Every run that
// writes keeps a journal (`--journal <file>`, else .demo/move-six/<project>-<time>.json): each doc it wrote, before and
// after. Each write is made only if its doc is still as it was read (`lastUpdateTime`, or not there yet for a new one): a
// doc changed meanwhile fails its batch, and the next pass reads it again. Run again, it writes only what is left.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
// A batch holds at most this many writes (Firestore takes 500 a request).
const BATCH = 400
// Passes over a workspace before it gives up: each one after the first is for docs changed while the last ran.
const PASSES = 5
// Someone heard from within this long is in the workspace (an away tab's heartbeat may come this late, D-331).
const HERE_MS = 180_000

async function loadApp() {
  const m = async (p) => (await runnerImport(`${root}${p}`)).module
  const founder = await m('src/model/packs/founder.ts')
  const { appTypeWrites } = await m('src/ops/appTypes.ts')
  const { NORTH_STAR_BUNDLES } = await m('src/bundles/index.ts')
  const { usesOf } = await m('src/model/uses.ts')
  const { FEATURE_LIST, ITEMS } = await m('src/model/cardMove.ts')
  const bundle = NORTH_STAR_BUNDLES.find((b) => b.id === founder.SIX_BUNDLE)
  // The six that keep a status (tested, as their file has it).
  const tested = new Set(founder.sixDocs().filter((d) => d.tested).map((d) => d.id))
  return { ...founder, appTypeWrites, bundle, usesOf, FEATURE_LIST, ITEMS, tested }
}

export function same(a, b) {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false
  const ka = Object.keys(a)
  return ka.length === Object.keys(b).length && ka.every((k) => same(a[k], b[k]))
}

// Who is in a workspace now: RTDB presence (`presence/{wid}/{uid}`, src/data/presence.ts) heard from lately.
export async function peopleIn(rtdb, wid, now = Date.now()) {
  const all = (await rtdb.ref(`presence/${wid}`).get()).val() ?? {}
  return Object.entries(all)
    .filter(([, p]) => typeof p?.ts === 'number' && now - p.ts < HERE_MS)
    .map(([uid, p]) => p.name || uid)
}

// A batch refused because a doc changed under it (its `lastUpdateTime`, or a new one already there).
const changedMeanwhile = (e) => e?.code === 9 || e?.code === 5 || e?.code === 6 || /FAILED_PRECONDITION|NOT_FOUND|ALREADY_EXISTS/i.test(String(e?.message))

// What a workspace's docs, as read, need written: each `{ path, kind, before, after, read }`, `before` null for a doc
// made, `read` its update time (a precondition). Pure but for `app`, so the test can call it on plain data.
export function planFor(app, read, now) {
  const { ws, record, types, cards, comparisons, rows } = read
  const out = []
  const wid = read.wid
  const at = (p) => `workspaces/${wid}/${p}`
  const uid = typeof ws.ownerId === 'string' && ws.ownerId ? ws.ownerId : 'north-star'
  const tests = app.usesOf(ws).includes('idea')
  const held = new Set(types.map((t) => t.id))
  const withCards = new Set(cards.map((c) => c.data.type).filter((t) => app.isSixId(t)))
  // The six as types of its own: all where it tests an idea, else those it has cards of.
  const wanted = (id) => !held.has(id) && (tests || withCards.has(id))
  for (const w of app.appTypeWrites(types, [app.bundle], now, uid).filter((w) => wanted(w.id)))
    out.push({ path: at(`cardTypes/${w.id}`), kind: 'type', before: null, after: w.set })
  if (tests && !record)
    out.push({
      path: at(`bundles/${app.bundle.id}`),
      kind: 'record',
      before: null,
      after: { version: app.bundle.version, owner: app.bundle.owner, ids: Object.fromEntries(app.sixOf(app.bundle.id).map((k) => [k, k])), at: now, by: uid },
    })
  // A tested card's status into its values; one already there wins, the top one goes either way.
  for (const c of cards) {
    if (!app.tested.has(c.data.type) || !('validation' in c.data)) continue
    const { validation, ...rest } = c.data
    const values = { ...(rest.values ?? {}) }
    if (values.validation === undefined && typeof validation === 'string') values.validation = validation
    out.push({ path: at(`cards/${c.id}`), kind: 'status', before: c.data, after: { ...rest, values }, read: c.read })
  }
  // A row's match from the old comparison docs, the one the app shows (model/fromDocs.ts' featureRowsFrom: the row's own,
  // else the last comparison naming it, in id order as they are read); the comparisons' go either way. One naming a
  // row the app shows matched to another of ours is said apart (`other match`): the app never showed it.
  const byRow = new Map(rows.map((r) => [r.id, r]))
  const shown = new Map()
  for (const c of [...comparisons].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)))
    if (typeof c.data.competitorFeatureId === 'string') shown.set(c.data.competitorFeatureId, c.data.featureId)
  for (const [rowId, featureId] of shown) {
    const row = byRow.get(rowId)
    if (row && typeof row.data.ours !== 'string' && typeof featureId === 'string')
      out.push({ path: at(`${app.ITEMS}/${rowId}`), kind: 'match', before: row.data, after: { ...row.data, ours: featureId }, read: row.read })
  }
  for (const c of comparisons) {
    const rowId = c.data.competitorFeatureId
    if (typeof rowId !== 'string') continue
    const row = byRow.get(rowId)
    const ours = row && (typeof row.data.ours === 'string' ? row.data.ours : shown.get(rowId))
    const kind = !row ? 'stray match' : ours === c.data.featureId ? 'comparison' : 'other match'
    const { competitorFeatureId: _gone, ...left } = c.data
    out.push({ path: at(`comparisons/${c.id}`), kind, before: c.data, after: left, read: c.read })
  }
  return out
}

// One workspace's docs as the plan reads them.
async function readWorkspace(db, wid, app) {
  const ws = db.collection('workspaces').doc(wid)
  const wsSnap = await ws.get()
  if (!wsSnap.exists) throw Object.assign(new Error(`no workspace ${wid}`), { gone: true })
  const docs = async (coll) => (await ws.collection(coll).get()).docs.map((d) => ({ id: d.id, data: d.data(), read: d.updateTime }))
  const record = await ws.collection('bundles').doc(app.bundle.id).get()
  const types = (await docs('cardTypes')).filter((t) => app.isSixId(t.id))
  const rows = (await docs(app.ITEMS)).filter((r) => r.data.list === app.FEATURE_LIST)
  return { wid, ws: wsSnap.data(), record: record.exists, types, cards: await docs('cards'), comparisons: await docs('comparisons'), rows }
}

// Counts by kind.
const countOf = (plan) => plan.reduce((o, w) => ({ ...o, [w.kind]: (o[w.kind] ?? 0) + 1 }), {})

// The update that turns one doc into another: each top key changed set (a map whole), each one gone deleted.
export function patchOf(from, to, FieldValue) {
  const out = {}
  for (const [k, v] of Object.entries(to)) if (!same(from[k], v)) out[k] = v
  for (const k of Object.keys(from)) if (!(k in to)) out[k] = FieldValue.delete()
  return out
}

// Writes a plan, batch by batch, each write only if its doc is as read; gives back what was written.
async function write(db, plan, FieldValue) {
  const done = []
  for (let i = 0; i < plan.length; i += BATCH) {
    const part = plan.slice(i, i + BATCH)
    const b = db.batch()
    for (const w of part) {
      const ref = db.doc(w.path)
      if (w.before === null) b.create(ref, w.after)
      else b.update(ref, patchOf(w.before, w.after, FieldValue), { lastUpdateTime: w.read })
    }
    try {
      await b.commit()
    } catch (e) {
      if (!changedMeanwhile(e)) throw e
      continue
    }
    done.push(...part)
  }
  return done
}

// Moves one workspace (or says what it would write). `journal(list)` keeps what was written.
export async function moveWorkspace(db, wid, opts = {}) {
  const { go = false, log = console.log, rtdb, nobodyCheck = true, journal = () => {}, now = Date.now(), FieldValue } = opts
  const app = opts.app ?? (await loadApp())
  if (go && nobodyCheck) {
    if (!rtdb) throw new Error(`can't see who is in ${wid} (no Realtime Database); nothing written`)
    const here = await peopleIn(rtdb, wid)
    if (here.length) throw new Error(`${here.length} in ${wid} now (${here.join(', ')}); nothing written, run it when nobody is`)
  }
  const counts = {}
  for (let pass = 1; ; pass++) {
    const plan = planFor(app, await readWorkspace(db, wid, app), now)
    if (!plan.length) break
    if (!go) {
      Object.assign(counts, countOf(plan))
      break
    }
    if (pass > PASSES) throw new Error(`${wid}: docs still changing after ${PASSES} passes; run it again`)
    const done = await write(db, plan, FieldValue)
    journal(done.map(({ path: p, before, after }) => ({ path: p, before, after })))
    for (const [k, n] of Object.entries(countOf(done))) counts[k] = (counts[k] ?? 0) + n
  }
  log(`${wid}: ${go ? 'wrote' : 'would write'} ${Object.keys(counts).length ? JSON.stringify(counts) : 'nothing'}`)
  return counts
}

// Every workspace named, one after another: one gone meanwhile is skipped, one that fails is named and the rest go on.
export async function moveAll(db, ids, opts = {}) {
  const { log = console.log } = opts
  const failed = []
  const gone = []
  const app = opts.app ?? (await loadApp())
  for (const [i, id] of ids.entries()) {
    log(`[${i + 1}/${ids.length}] ${id}`)
    try {
      await moveWorkspace(db, id, { ...opts, app })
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
  log(`${ids.length - failed.length - gone.length} done, ${gone.length} gone${named(gone)}, ${failed.length} failed${named(failed.map((f) => f.id))}`)
  return { failed, gone }
}

// Undoes a journal: each doc put back as it was before the run, only if it is still as the run left it.
export async function moveBack(db, entries, opts = {}) {
  const { log = console.log, FieldValue } = opts
  const kept = []
  let back = 0
  for (const e of [...entries].reverse()) {
    const snap = await db.doc(e.path).get()
    if (!snap.exists || !same(snap.data(), e.after)) {
      kept.push(e.path)
      continue
    }
    try {
      if (e.before === null) await db.doc(e.path).delete({ lastUpdateTime: snap.updateTime })
      else await db.doc(e.path).update(patchOf(e.after, e.before, FieldValue), { lastUpdateTime: snap.updateTime })
      back++
    } catch (err) {
      if (!changedMeanwhile(err)) throw err
      kept.push(e.path)
    }
  }
  log(`${back} put back, ${kept.length} changed since and left as they are${kept.length ? `: ${kept.slice(0, 10).join(', ')}${kept.length > 10 ? ' …' : ''}` : ''}`)
  return { back, kept }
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
  const databaseURL = live ? `https://${project}-default-rtdb.europe-west1.firebasedatabase.app` : `http://${env.FIREBASE_DATABASE_EMULATOR_HOST}?ns=${project}-default-rtdb`
  const firestore = live ? 'firestore.googleapis.com' : env.FIRESTORE_EMULATOR_HOST
  return { project, databaseURL, firestore, said: `project ${project}${live ? ' (LIVE)' : ''}, Firestore ${firestore}, RTDB ${databaseURL}` }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const argv = process.argv.slice(2)
  const arg = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined)
  const wid = arg('--workspace')
  const all = argv.includes('--all')
  const backFile = arg('--back')
  const live = argv.includes('--live')
  if ([!!wid, all, !!backFile].filter(Boolean).length !== 1) {
    console.error('usage: node scripts/move-six.mjs (--workspace <wid> | --all | --back <journal>) [--go] [--live] [--journal <file>]')
    process.exit(2)
  }
  const target = targetOf(live)
  console.log(target.said)
  const require = createRequire(`${root}functions/package.json`)
  const { initializeApp } = require('firebase-admin/app')
  const { getFirestore, FieldValue } = require('firebase-admin/firestore')
  const { getDatabase } = require('firebase-admin/database')
  initializeApp({ projectId: target.project, databaseURL: target.databaseURL })
  try {
    const db = getFirestore()
    if (backFile) {
      const { back, kept } = await moveBack(db, JSON.parse(fs.readFileSync(backFile, 'utf8')).entries, { FieldValue })
      process.exit(kept.length && !back ? 1 : 0)
    }
    const go = argv.includes('--go')
    const file = arg('--journal') ?? path.join(root, '.demo', 'move-six', `${target.project}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
    const entries = []
    const journal = (list) => {
      if (!list.length) return
      entries.push(...list)
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(file, `${JSON.stringify({ project: target.project, entries }, null, 1)}\n`)
    }
    const opts = { go, rtdb: getDatabase(), journal, FieldValue }
    let failedAny = false
    if (wid) await moveWorkspace(db, wid, opts)
    else {
      const ids = (await db.collection('workspaces').get()).docs.map((d) => d.id)
      console.log(`${ids.length} workspaces`)
      failedAny = (await moveAll(db, ids, opts)).failed.length > 0
    }
    if (entries.length) console.log(`journal: ${file} (${entries.length} docs; --back undoes them)`)
    process.exit(failedAny ? 1 : 0)
  } catch (e) {
    console.error(e instanceof Error ? e.message : e)
    process.exit(1)
  }
}
