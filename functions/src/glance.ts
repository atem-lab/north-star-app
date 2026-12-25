// Each person's glance of each workspace they're in (docs/specs/glance.md, REFACTOR-PLAN D1): what the workspaces page
// shows of it without opening it, made here from the workspace and kept in `users/{uid}/glance/{wid}`, which only that
// person reads and no browser writes. The refresh itself is model/glanceRefresh.ts', written once (D-494, port 2): this is
// its source in Firestore, read with the admin SDK. Writes in a workspace come in bursts (several people typing), so a
// refresh is asked for through the task queue at most once per window (`enqueueRefresh`).
import { createHash } from 'node:crypto'
import type { Firestore } from 'firebase-admin/firestore'
import { refreshGlances as refresh, type GlanceSource, type GlanceWs } from '../../src/model/glanceRefresh'
import type { SummaryDoc } from '../../src/model/summary'

// One refresh per workspace per window at most: what others did shows on the page within about this long.
export const GLANCE_WINDOW_S = 20
// A Firestore `in` holds at most 30 values.
const IN_MAX = 30

export const glanceRef = (db: Firestore, uid: string, wid: string) => db.doc(`users/${uid}/glance/${wid}`)

// The refresh's task id for a workspace in a window: the same for every write in that window, so the queue takes the
// first and refuses the rest. Hashed, as Cloud Tasks asks (ids with sequential prefixes slow the queue).
export function refreshId(wid: string, now: number, uids?: readonly string[]): string {
  const bucket = Math.floor(now / (GLANCE_WINDOW_S * 1000))
  return createHash('sha256').update(`${wid}|${bucket}|${uids ? [...uids].sort().join(',') : '*'}`).digest('hex').slice(0, 40)
}
// When a window's refresh runs: at its end, so it sees every write made in it.
export const refreshAt = (now: number) => new Date((Math.floor(now / (GLANCE_WINDOW_S * 1000)) + 1) * GLANCE_WINDOW_S * 1000)

// The tasks read for thirty people at most, and of each only what a glance shows (glanceRefresh.ts' taskOf).
const TASKS_MAX = 1000
const TASK_READ = ['title', 'pieceId', 'col', 'assignee', 'due', 'givenAt', 'givenBy']

const chunks = <T,>(list: readonly T[], n: number) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))

type Snap = { id: string; data: () => Record<string, unknown> | undefined }
const raw = (d: Snap) => ({ id: d.id, data: d.data() ?? {} })

function firestoreSource(db: Firestore): GlanceSource {
  const root = (wid: string) => db.doc(`workspaces/${wid}`)
  const writer = db.bulkWriter()
  return {
    workspace: async (wid) => (await root(wid).get()).data() as GlanceWs | undefined,
    reads: async (wid, uids) => new Map((await db.getAll(...uids.map((u) => root(wid).collection('threadReads').doc(u)))).map((r) => [r.id, r.data()])),
    keys: async (wid, uids) => new Map((await db.getAll(...uids.map((u) => glanceRef(db, u, wid)))).map((s) => [s.ref.parent.parent!.id, s.data()?.key as string | undefined])),
    picture: async (wid) => ((await root(wid).collection('summary').doc('main').get()).data() as SummaryDoc | undefined) ?? null,
    asking: async (wid) => (await db.collection('joinRequests').where('workspaceId', '==', wid).count().get()).data().count,
    changesSince: async (wid, after, max) => (await root(wid).collection('changes').where('at', '>', after).orderBy('at', 'desc').limit(max).get()).docs.map(raw),
    threadsSince: async (wid, after, max) => (await root(wid).collection('threads').where('lastAt', '>', after).orderBy('lastAt', 'desc').limit(max).get()).docs.map(raw),
    tasksOf: async (wid, uids) => (await Promise.all(chunks(uids, IN_MAX).map((part) => root(wid).collection('tasks').where('assignee', 'in', part).select(...TASK_READ).limit(TASKS_MAX).get()))).flatMap((s) => s.docs.map(raw)),
    pieces: async (wid, ids) => (await db.getAll(...ids.map((p) => root(wid).collection('pieces').doc(p)))).filter((d) => d.exists).map(raw),
    members: async (wid, uids) => (await db.getAll(...uids.map((u) => root(wid).collection('members').doc(u)))).filter((d) => d.exists).map(raw),
    hash: (text) => createHash('sha256').update(text).digest('base64url').slice(0, 22),
    write: (uid, wid, g) => void writer.set(glanceRef(db, uid, wid), g),
    remove: (uid, wid) => void writer.delete(glanceRef(db, uid, wid)),
    done: () => writer.close(),
  }
}

// Makes and writes the glances of `wid` for `only` (default: every member), and deletes those of people no longer in
// it (`gone`). Returns how many were written (model/glanceRefresh.ts).
export const refreshGlances = (db: Firestore, wid: string, o: { only?: readonly string[]; gone?: readonly string[]; now?: number } = {}) =>
  refresh(firestoreSource(db), wid, { ...o, now: o.now ?? Date.now() })
