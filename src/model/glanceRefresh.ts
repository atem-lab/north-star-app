// Refreshing a workspace's glances (docs/specs/glance.md, D-490), written once for both of its sources (D-494, port 2,
// docs/specs/demo-seam.md §2): the server's reads Firestore with the admin SDK (functions/src/glance.ts), memory's reads
// Firebase in memory (src/memory/functions.ts), so the pages with no Firebase get their glances by the server's own
// steps. What it reads, in which order, how much, what a document's fields mean and which glance changed are here; a
// source only answers each read, as raw documents.
//
// A refresh reads the workspace once for every member it makes a glance for: their read marks, the change log since
// the oldest of their visits, the conversations written in since then, the tasks given to them and the decks those are
// on, the names of who moved, who asks to join, the picture; then writes each glance that changed.
import { glanceKey, makeGlance, type Glance } from './glance'
import { fromChangeDoc, type ChangeEntry } from './changeLog'
import type { SummaryDoc } from './summary'

// The change log read for a workspace's glances at most (newest first, since the oldest visit among them).
const GLANCE_CHANGES_READ = 500
// The conversations read for them at most (newest written first, since the oldest visit among them).
const GLANCE_THREADS_READ = 300

type Raw = { id: string; data: Record<string, unknown> }
type Reads = { visited?: number; tasks?: number; seen?: Record<string, number> }
export type GlanceWs = { memberIds?: string[]; roles?: Record<string, string> }

// What a refresh asks of where the workspace is kept. Lists come as raw documents; `undefined` is a document not there.
export type GlanceSource = {
  workspace(wid: string): Promise<GlanceWs | undefined>
  // Each person's read marks (`threadReads/{uid}`) and the key of the glance kept for them.
  reads(wid: string, uids: readonly string[]): Promise<Map<string, Reads | undefined>>
  keys(wid: string, uids: readonly string[]): Promise<Map<string, string | undefined>>
  picture(wid: string): Promise<SummaryDoc | null>
  asking(wid: string): Promise<number>
  // Written after `after` (a change's `at`, a conversation's `lastAt`), newest first, at most `max`.
  changesSince(wid: string, after: number, max: number): Promise<Raw[]>
  threadsSince(wid: string, after: number, max: number): Promise<Raw[]>
  tasksOf(wid: string, uids: readonly string[]): Promise<Raw[]>
  pieces(wid: string, ids: readonly string[]): Promise<Raw[]>
  members(wid: string, uids: readonly string[]): Promise<Raw[]>
  // A glance's key, short (the server hashes it).
  hash(text: string): string
  write(uid: string, wid: string, glance: Glance & { key: string }): void
  remove(uid: string, wid: string): void
  // Every write and remove asked for, done.
  done(): Promise<void>
}

const str = (v: unknown) => (typeof v === 'string' ? v : undefined)
const num = (v: unknown) => (typeof v === 'number' ? v : undefined)

const threadOf = ({ id, data: t }: Raw) => {
  if (typeof t.lastAt !== 'number' || typeof t.uid !== 'string') return []
  const mentions = Array.isArray(t.mentions) ? t.mentions.filter((m: unknown): m is string => typeof m === 'string') : undefined
  return [{ id, lastAt: t.lastAt, uid: t.uid, ...(str(t.lastUid) && { lastUid: str(t.lastUid) }), ...(str(t.lastName) && { lastName: str(t.lastName) }), ...(t.resolved === true && { resolved: true }), ...(mentions && { mentions }) }]
}
const taskOf = ({ id, data: t }: Raw) => ({ id, title: str(t.title) ?? '', pieceId: str(t.pieceId) ?? '', col: str(t.col) ?? '', assignee: str(t.assignee), due: str(t.due), givenAt: num(t.givenAt), givenBy: str(t.givenBy) })

// Makes and writes the glances of `wid` for `only` (default: every member), and removes those of people no longer in
// it (`gone`). Returns how many were written. A workspace gone takes every glance named in `gone` with it.
export async function refreshGlances(src: GlanceSource, wid: string, o: { only?: readonly string[]; gone?: readonly string[]; now: number }): Promise<number> {
  const ws = await src.workspace(wid)
  const members = ws?.memberIds ?? []
  const gone = [...new Set([...(o.gone ?? []), ...(o.only ?? []).filter((u) => !members.includes(u))])]
  for (const u of gone) src.remove(u, wid)
  const uids = (o.only ?? members).filter((u) => members.includes(u))
  if (!ws || !uids.length) return (await src.done(), 0)

  const [readOf, keyOf, picture, asking] = await Promise.all([
    src.reads(wid, uids),
    src.keys(wid, uids),
    src.picture(wid),
    uids.some((u) => ws.roles?.[u] === 'owner') ? src.asking(wid) : 0,
  ])

  // The change log and the conversations since the oldest visit among them, newest first, bounded.
  const visits = uids.map((u) => readOf.get(u)?.visited).filter((v): v is number => typeof v === 'number')
  let changes: ChangeEntry[] = []
  let full = false
  let threads: ReturnType<typeof threadOf> = []
  if (visits.length) {
    const oldest = Math.min(...visits)
    const [got, talk] = await Promise.all([src.changesSince(wid, oldest, GLANCE_CHANGES_READ), src.threadsSince(wid, oldest, GLANCE_THREADS_READ)])
    changes = got.map((d) => fromChangeDoc(d.id, d.data)).filter((e): e is ChangeEntry => !!e)
    full = got.length >= GLANCE_CHANGES_READ
    threads = talk.flatMap(threadOf)
  }

  // The tasks given to any of them, and the decks those are on (their finished columns).
  const tasks = (await src.tasksOf(wid, uids)).map(taskOf)
  const deckIds = [...new Set(tasks.map((t) => t.pieceId).filter((p) => !!p))]
  const decks = deckIds.length ? (await src.pieces(wid, deckIds)).map((d) => ({ id: d.id, kanban: d.data.kanban })) : []

  // The names of who moved (the people list's), only theirs.
  const movers = [...new Set(changes.map((c) => c.by))]
  const names: Record<string, string> = {}
  if (movers.length) for (const m of await src.members(wid, movers)) if (typeof m.data.name === 'string') names[m.id] = m.data.name

  let wrote = 0
  for (const uid of uids) {
    const g = makeGlance({ wid, uid, now: o.now, reads: readOf.get(uid), changes, full, threads, names, tasks, decks, owner: ws.roles?.[uid] === 'owner', asking, picture })
    const key = src.hash(glanceKey(g))
    if (keyOf.get(uid) === key) continue
    src.write(uid, wid, { ...g, key })
    wrote++
  }
  await src.done()
  return wrote
}
