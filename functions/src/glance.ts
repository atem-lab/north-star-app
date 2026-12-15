// Each person's glance of each workspace they're in (docs/specs/glance.md, REFACTOR-PLAN D1): what the workspaces page
// shows of it without opening it, made here from the workspace and kept in `users/{uid}/glance/{wid}`, which only that
// person reads and no browser writes. Made by model/glance.ts' `makeGlance`, the same code the page's gallery runs.
//
// A refresh reads the workspace once for every member it makes a glance for: their read marks, the change log since
// the oldest of their visits, the conversations written in since then, the tasks given to them and the decks those are on, the names of who moved, who asks to
// join, the picture; then writes each glance that changed. Writes in a workspace come in bursts (several people
// typing), so a refresh is asked for through the task queue at most once per window (`enqueueRefresh`).
import { createHash } from 'node:crypto'
import type { Firestore } from 'firebase-admin/firestore'
import { glanceKey, makeGlance } from '../../src/model/glance'
import { fromChangeDoc, type ChangeEntry } from '../../src/model/changeLog'
import type { SummaryDoc } from '../../src/model/summary'

// One refresh per workspace per window at most: what others did shows on the page within about this long.
export const GLANCE_WINDOW_S = 20
// The change log read for a workspace's glances at most (newest first, since the oldest visit among them).
const GLANCE_CHANGES_READ = 500
// The conversations read for them at most (newest written first, since the oldest visit among them).
const GLANCE_THREADS_READ = 300
// A Firestore `in` holds at most 30 values.
const IN_MAX = 30

export const glanceRef = (db: Firestore, uid: string, wid: string) => db.doc(`users/${uid}/glance/${wid}`)

type Ws = { memberIds?: string[]; roles?: Record<string, string> }
type Thread = { id: string; lastAt: number; uid: string; lastUid?: string; lastName?: string; resolved?: boolean; mentions?: string[] }

// The refresh's task id for a workspace in a window: the same for every write in that window, so the queue takes the
// first and refuses the rest. Hashed, as Cloud Tasks asks (ids with sequential prefixes slow the queue).
export function refreshId(wid: string, now: number, uids?: readonly string[]): string {
  const bucket = Math.floor(now / (GLANCE_WINDOW_S * 1000))
  return createHash('sha256').update(`${wid}|${bucket}|${uids ? [...uids].sort().join(',') : '*'}`).digest('hex').slice(0, 40)
}
// When a window's refresh runs: at its end, so it sees every write made in it.
export const refreshAt = (now: number) => new Date((Math.floor(now / (GLANCE_WINDOW_S * 1000)) + 1) * GLANCE_WINDOW_S * 1000)

const chunks = <T,>(list: readonly T[], n: number) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))

// Makes and writes the glances of `wid` for `only` (default: every member), and deletes those of people no longer in
// it (`gone`). Returns how many were written. A workspace gone takes every glance named in `gone` with it.
export async function refreshGlances(db: Firestore, wid: string, o: { only?: readonly string[]; gone?: readonly string[]; now?: number } = {}): Promise<number> {
  const now = o.now ?? Date.now()
  const wsSnap = await db.doc(`workspaces/${wid}`).get()
  const ws = wsSnap.data() as Ws | undefined
  const members = ws?.memberIds ?? []
  const gone = [...new Set([...(o.gone ?? []), ...(o.only ?? []).filter((u) => !members.includes(u))])]
  const writer = db.bulkWriter()
  for (const u of gone) void writer.delete(glanceRef(db, u, wid))
  const uids = (o.only ?? members).filter((u) => members.includes(u))
  if (!ws || !uids.length) return (await writer.close(), 0)

  const root = db.doc(`workspaces/${wid}`)
  const [reads, olds, summary, asking] = await Promise.all([
    db.getAll(...uids.map((u) => root.collection('threadReads').doc(u))),
    db.getAll(...uids.map((u) => glanceRef(db, u, wid))),
    root.collection('summary').doc('main').get(),
    uids.some((u) => ws.roles?.[u] === 'owner') ? db.collection('joinRequests').where('workspaceId', '==', wid).count().get() : null,
  ])
  const readOf = new Map(reads.map((r) => [r.id, r.data() as { visited?: number; tasks?: number; seen?: Record<string, number> } | undefined]))

  // The change log since the oldest visit among them, newest first, bounded.
  const visits = uids.map((u) => readOf.get(u)?.visited).filter((v): v is number => typeof v === 'number')
  let changes: ChangeEntry[] = []
  let full = false
  let threads: Thread[] = []
  if (visits.length) {
    const oldest = Math.min(...visits)
    const [got, talk] = await Promise.all([
      root.collection('changes').where('at', '>', oldest).orderBy('at', 'desc').limit(GLANCE_CHANGES_READ).get(),
      root.collection('threads').where('lastAt', '>', oldest).orderBy('lastAt', 'desc').limit(GLANCE_THREADS_READ).get(),
    ])
    changes = got.docs.map((d) => fromChangeDoc(d.id, d.data())).filter((e): e is ChangeEntry => !!e)
    full = got.size >= GLANCE_CHANGES_READ
    threads = talk.docs.flatMap((d) => {
      const t = d.data()
      if (typeof t.lastAt !== 'number' || typeof t.uid !== 'string') return []
      return [{ id: d.id, lastAt: t.lastAt, uid: t.uid, ...(typeof t.lastUid === 'string' && { lastUid: t.lastUid }), ...(typeof t.lastName === 'string' && { lastName: t.lastName }), ...(t.resolved === true && { resolved: true }), ...(Array.isArray(t.mentions) && { mentions: t.mentions.filter((m: unknown): m is string => typeof m === 'string') }) }]
    })
  }

  // The tasks given to any of them, and the decks those are on (their finished columns).
  const tasks = (await Promise.all(chunks(uids, IN_MAX).map((part) => root.collection('tasks').where('assignee', 'in', part).get()))).flatMap((s) =>
    s.docs.map((d) => ({ id: d.id, ...(d.data() as { title?: string; due?: string; pieceId?: string; col?: string; assignee?: string; givenAt?: number; givenBy?: string }) })),
  )
  const deckIds = [...new Set(tasks.map((t) => t.pieceId).filter((p): p is string => !!p))]
  const decks = deckIds.length ? (await db.getAll(...deckIds.map((p) => root.collection('pieces').doc(p)))).filter((d) => d.exists).map((d) => ({ id: d.id, kanban: d.data()?.kanban })) : []

  // The names of who moved (the people list's), only theirs.
  const movers = [...new Set(changes.map((c) => c.by))]
  const names: Record<string, string> = {}
  if (movers.length) for (const m of await db.getAll(...movers.map((u) => root.collection('members').doc(u)))) if (typeof m.data()?.name === 'string') names[m.id] = m.data()!.name

  const picture = (summary.data() as SummaryDoc | undefined) ?? null
  let wrote = 0
  const keptOf = new Map(olds.map((s) => [s.ref.parent.parent!.id, s.data()?.key as string | undefined]))
  for (const uid of uids) {
    const g = makeGlance({
      wid,
      uid,
      now,
      reads: readOf.get(uid),
      changes,
      full,
      threads,
      names,
      tasks: tasks.map((t) => ({ id: t.id, title: t.title ?? '', pieceId: t.pieceId ?? '', col: t.col ?? '', assignee: t.assignee, due: t.due, givenAt: t.givenAt, givenBy: t.givenBy })),
      decks,
      owner: ws.roles?.[uid] === 'owner',
      asking: asking?.data().count ?? 0,
      picture,
    })
    const key = createHash('sha256').update(glanceKey(g)).digest('base64url').slice(0, 22)
    if (keptOf.get(uid) === key) continue
    void writer.set(glanceRef(db, uid, wid), { ...g, key })
    wrote++
  }
  await writer.close()
  return wrote
}
