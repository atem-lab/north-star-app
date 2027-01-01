// The move (scripts/move-six.mjs, founder-bundle.md §8 step 5) on the emulators:
//   npm run test:move-six   (firebase emulators:exec … "node tests/move-six.emu.mjs")
// Three workspaces: one that tests an idea (its record and the six written, a tested card's status into its values, a
// row's match from its comparison), one that doesn't but has a problem (only that type written), one already moved
// (nothing). A dry run writes nothing; the app reads the same cards and matches before and after; run again, nothing;
// the journal undone puts every doc back; someone in the workspace stops it. Needs Firestore and the Realtime Database.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'
import { moveAll, moveBack, moveWorkspace, same, targetOf } from '../scripts/move-six.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const require = createRequire(`${root}functions/package.json`)
const { initializeApp } = require('firebase-admin/app')
const { getFirestore, FieldValue } = require('firebase-admin/firestore')
const { getDatabase } = require('firebase-admin/database')
const target = targetOf(false)
initializeApp({ projectId: target.project, databaseURL: target.databaseURL })
const db = getFirestore()
const rtdb = getDatabase()

const { fromDocs, WS_COLLECTIONS } = (await runnerImport(`${root}src/model/fromDocs.ts`)).module
const { sixDocs } = (await runnerImport(`${root}src/model/packs/founder.ts`)).module

const quiet = () => {}
let n = 0
const ok = (what) => console.log(`  ok ${++n} ${what}`)
const WS = { ownerId: 'u1', memberIds: ['u1'], roles: { u1: 'owner' }, inviteCode: 'MOVE0001', createdAt: 1 }
const card = (type, extra = {}) => ({ type, pieceId: 'p1', title: `a ${type}`, x: 0, y: 0, createdAt: 1, updatedAt: 1, ...extra })

async function seed(wid, ws, docs) {
  const ref = db.collection('workspaces').doc(wid)
  await ref.set({ name: wid, ...WS, ...ws })
  const b = db.batch()
  for (const [coll, list] of Object.entries(docs)) for (const [id, d] of Object.entries(list)) b.set(ref.collection(coll).doc(id), d)
  await b.commit()
}
async function read(wid) {
  const ref = db.collection('workspaces').doc(wid)
  const out = {}
  for (const c of [...new Set([...WS_COLLECTIONS, 'items', 'bundles'])]) out[c] = (await ref.collection(c).get()).docs.map((d) => ({ ...d.data(), id: d.id })).sort((a, b) => (a.id < b.id ? -1 : 1))
  return out
}
// What the app reads: each card's status and fields, each row's match.
const seen = (docs) => {
  const ws = fromDocs(docs)
  return { cards: ws.cards.map((c) => ({ id: c.id, type: c.type, validation: c.validation ?? null })), rows: ws.competitorFeatures.map((r) => ({ id: r.id, ours: r.ours ?? null })) }
}

// One that tests an idea (no `uses`: from before use cases).
await seed('idea-1', {}, {
  cards: {
    cu: card('customer', { validation: 'testing' }),
    id: card('idea', { validation: 'hypothesis', values: { validation: 'validated' } }),
    fe: card('feature', { values: { status: 'planned' } }),
    f2: card('feature'),
    co: card('competitor'),
  },
  items: { r1: { cardId: 'co', list: 'features', values: { name: 'Same-day' }, createdAt: 1 }, r2: { cardId: 'co', list: 'features', values: { name: 'Mine' }, ours: 'fe', createdAt: 1 } },
  comparisons: {
    // Two of ours naming the same row: the app shows the last in id order (fe_co), as the move keeps it.
    f2_co: { featureId: 'f2', competitorId: 'co', competitorFeatureId: 'r1' },
    fe_co: { featureId: 'fe', competitorId: 'co', competitorFeatureId: 'r1', criteria: { k1: 'met' } },
    // Naming a row that says its own match already (r2: fe), as another of ours: the app shows the row's.
    z2_co: { featureId: 'f2', competitorId: 'co', competitorFeatureId: 'r2' },
    gone_co: { featureId: 'fe', competitorId: 'co', competitorFeatureId: 'nowhere' },
  },
})
// One for selling, with a problem left.
await seed('sell-1', { uses: ['sell'] }, { cards: { pr: card('problem', { validation: 'testing' }), de: card('ct-deal', { values: { stage: 'won' } }) } })

const before = { idea: await read('idea-1'), sell: await read('sell-1') }
const dry = await moveWorkspace(db, 'idea-1', { log: quiet })
assert.deepEqual(dry, { type: 6, record: 1, status: 2, match: 1, comparison: 1, 'other match': 2, 'stray match': 1 })
assert.ok(same(await read('idea-1'), before.idea))
ok('a dry run counts and writes nothing')

const entries = []
const GO = { go: true, log: quiet, rtdb, FieldValue, journal: (l) => entries.push(...l) }
assert.equal((await moveAll(db, ['idea-1', 'sell-1', 'nobody-here'], { ...GO })).gone.length, 1)
const after = { idea: await read('idea-1'), sell: await read('sell-1') }
const six = sixDocs().map((d) => d.id)
assert.deepEqual(after.idea.cardTypes.map((t) => t.id).sort(), [...six].sort())
assert.ok(after.idea.cardTypes.every((t) => t.bundle === 'founder' && t.createdBy === 'u1'))
assert.deepEqual(after.idea.bundles.map(({ id, version, owner, ids, by }) => ({ id, version, owner, ids, by })), [{ id: 'founder', version: '1.0', owner: 'northstar', ids: Object.fromEntries(six.map((k) => [k, k])), by: 'u1' }])
ok('a workspace that tests an idea holds the six and Test an idea\'s record')

const cu = after.idea.cards.find((c) => c.id === 'cu')
const id = after.idea.cards.find((c) => c.id === 'id')
assert.deepEqual([cu.validation, cu.values], [undefined, { validation: 'testing' }])
assert.deepEqual([id.validation, id.values], [undefined, { validation: 'validated' }])
assert.ok(same(after.idea.cards.find((c) => c.id === 'fe'), before.idea.cards.find((c) => c.id === 'fe')))
ok("a tested card's status in its values, one already there kept; an untested card untouched")

assert.equal(after.idea.items.find((r) => r.id === 'r1').ours, 'fe')
assert.equal(after.idea.items.find((r) => r.id === 'r2').ours, 'fe')
assert.deepEqual(after.idea.comparisons.find((c) => c.id === 'fe_co'), { id: 'fe_co', featureId: 'fe', competitorId: 'co', criteria: { k1: 'met' } })
assert.equal(after.idea.comparisons.find((c) => c.id === 'gone_co').competitorFeatureId, undefined)
ok("a row says its match itself, the comparison keeps its scores; a match to no row goes")

assert.deepEqual(seen(after.idea), seen(before.idea))
assert.deepEqual(seen(after.sell), seen(before.sell))
ok('the app reads the same statuses and matches before and after')

assert.deepEqual(after.sell.cardTypes.map((t) => t.id), ['problem'])
assert.deepEqual(after.sell.bundles, [])
assert.deepEqual(after.sell.cards.find((c) => c.id === 'pr').values, { validation: 'testing' })
ok('one that doesn\'t test an idea gets only the type it has cards of, no record')

assert.deepEqual(await moveWorkspace(db, 'idea-1', GO), {})
assert.deepEqual(await moveWorkspace(db, 'sell-1', GO), {})
ok('run again, nothing is left to write')

// Someone changes a moved card; the rest go back, it stays.
await db.doc('workspaces/idea-1/cards/cu').update({ title: 'changed since' })
const back = await moveBack(db, entries, { log: quiet, FieldValue })
assert.deepEqual(back.kept, ['workspaces/idea-1/cards/cu'])
const undone = { idea: await read('idea-1'), sell: await read('sell-1') }
assert.ok(same(undone.sell, before.sell))
const strip = (d) => ({ ...d, cards: d.cards.filter((c) => c.id !== 'cu') })
assert.ok(same(strip(undone.idea), strip(before.idea)))
ok('the journal undone puts every doc back as it was, but one changed since, which stays')

await rtdb.ref('presence/sell-1/u2').set({ name: 'Bob', ts: Date.now() })
await assert.rejects(moveWorkspace(db, 'sell-1', GO), /1 in sell-1 now \(Bob\); nothing written/)
ok('someone in the workspace stops it, nothing written')

console.log(`move-six: ${n} ok`)
process.exit(0)
