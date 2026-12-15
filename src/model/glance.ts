// What the workspaces page shows of one workspace for one person (REFACTOR-PLAN D1, docs/specs/glance.md): their last
// visit, what others did since, their unfinished tasks, how many ask to join, its picture. Made by the server
// (functions' refreshGlance) into `users/{uid}/glance/{wid}`, read by the page with one listener. Pure: the server
// makes it with this code, the page and its gallery read its shape, the tests run it in node.
import { changeGroup, type ChangeEntry } from './changeLog'
import type { SummaryDoc } from './summary'
import { doneCols, isFinished } from './tasks'
import { freshTalk } from './talk'
import type { KanbanSetup } from '../data/tasks'

// What one person did since your visit: how many things of each kind (changeGroup: cards, texts, tasks…) they touched,
// each thing once however often it changed (the log holds no text, D-312). A card's place on a plane
// (`{plane}_{card}`) is that card. An entry of several kinds doesn't say which id is which: each of its kinds counts
// once and the rest go to its cards (else its first kind), so no entry says more than it touched (REFACTOR-PLAN D4).
export type SinceLine = { by: string; at: number; kinds: Record<string, number> }
const cardOfPlace = (id: string) => id.slice(id.lastIndexOf('_') + 1)
export function sinceLines(list: readonly ChangeEntry[]): SinceLine[] {
  type Gather = { by: string; at: number; ids: Map<string, Set<string>>; more: Map<string, number> }
  const by = new Map<string, Gather>()
  for (const e of list) {
    const p = by.get(e.by) ?? { by: e.by, at: e.at, ids: new Map(), more: new Map() }
    p.at = Math.max(p.at, e.at)
    const groups = [...new Set(e.kinds.map(changeGroup))]
    const ids = [...new Set(e.ids.filter(Boolean).map((id) => (e.kinds.includes('places') ? cardOfPlace(id) : id)))]
    const add = (g: string, n: number) => p.more.set(g, (p.more.get(g) ?? 0) + n)
    if (groups.length === 1) {
      const g = groups[0]
      if (!ids.length) add(g, 1)
      else p.ids.set(g, new Set([...(p.ids.get(g) ?? []), ...ids]))
    } else if (groups.length) {
      const main = groups.includes('cards') ? 'cards' : groups[0]
      const rest = Math.max(0, ids.length - groups.length)
      for (const g of groups) add(g, 1 + (g === main ? rest : 0))
    }
    by.set(e.by, p)
  }
  return [...by.values()]
    .map(({ by, at, ids, more }) => {
      const kinds: Record<string, number> = {}
      for (const g of new Set([...ids.keys(), ...more.keys()])) kinds[g] = (ids.get(g)?.size ?? 0) + (more.get(g) ?? 0)
      return { by, at, kinds }
    })
    .sort((a, b) => b.at - a.at)
}

// A task given to you that isn't finished, as the page lists it.
export type MyTask = { id: string; title: string; due?: string; pieceId: string; givenAt?: number; givenBy?: string }

// Talk since your visit (REFACTOR-PLAN D3): the open conversations someone else wrote in that you haven't read since
// (Talk's own rule, model/talk.ts), how many of them mention you, when the newest was written, and who wrote last in
// them, newest first (at most GLANCE_WRITERS_MAX; `others`: how many more). Messages aren't in the change log (they
// aren't undone, D-197): the server reads them off the threads.
export type TalkNew = { threads: number; mentions: number; at: number; writers: { by: string; name?: string }[]; others: number }

// What the page reads of one workspace (`users/{uid}/glance/{wid}`).
export type Moved = SinceLine & { name?: string }
export type Glance = {
  wid: string
  at: number
  visited?: number
  tasksSeen?: number
  // Others since your visit, newest first, at most GLANCE_MOVED_MAX people; `cut`: there was more than was read.
  moved: Moved[]
  cut: boolean
  // None new (or a glance made before talk was read): null or missing.
  talk?: TalkNew | null
  // Yours, unfinished, by when they're due, at most GLANCE_TASKS_MAX; `more`: there are more.
  tasks: MyTask[]
  more: boolean
  // People asking to join (owners only; 0 for others).
  asking: number
  // The picture as summary/main holds it (model/summary.ts' readSummary draws it).
  picture: Omit<SummaryDoc, 'by'> | null
}
export const GLANCE_MOVED_MAX = 10
export const GLANCE_TASKS_MAX = 50
const GLANCE_WRITERS_MAX = 3

// Soonest due first, none last (days are `YYYY-MM-DD`, so they sort as text; localeCompare would put a `~` first).
export const byDue = (a?: string, b?: string) => (a === b ? 0 : !a ? 1 : !b ? -1 : a < b ? -1 : 1)

type TaskLike = MyTask & { assignee?: string; col: string }
type DeckLike = { id: string; kanban?: KanbanSetup | unknown }
type ThreadLike = { id: string; lastAt: number; lastUid?: string; lastName?: string; uid: string; resolved?: boolean; mentions?: string[] }

function talkSince(threads: readonly ThreadLike[], seen: Record<string, number> | undefined, uid: string, visited: number | undefined): TalkNew | null {
  if (!visited) return null
  const { fresh, mentions } = freshTalk(threads.filter((t) => t.lastAt > visited), seen, uid)
  if (!fresh.length) return null
  const newest = [...fresh].sort((a, b) => b.lastAt - a.lastAt)
  const writers = new Map<string, string | undefined>()
  for (const t of newest) {
    const by = t.lastUid ?? t.uid
    if (!writers.has(by)) writers.set(by, t.lastName)
  }
  const shown = [...writers].slice(0, GLANCE_WRITERS_MAX).map(([by, name]) => ({ by, ...(name && { name }) }))
  return { threads: fresh.length, mentions, at: newest[0].lastAt, writers: shown, others: writers.size - shown.length }
}

// One person's glance of one workspace, from what the server read for all its members at once: their read marks,
// the change log since the oldest visit among them (newest first; `full`: the read stopped at its cap), the
// people list's names, the tasks given to any of them, the decks those are on, the conversations written in since the
// oldest visit, who asks to join, the picture.
export function makeGlance(o: {
  wid: string
  uid: string
  now: number
  reads?: { visited?: number; tasks?: number; seen?: Record<string, number> }
  changes: readonly ChangeEntry[]
  threads?: readonly ThreadLike[]
  full?: boolean
  names: Record<string, string>
  tasks: readonly TaskLike[]
  decks: readonly DeckLike[]
  owner: boolean
  asking: number
  picture: SummaryDoc | null
}): Glance {
  const visited = o.reads?.visited
  // Never visited: nothing is new (it would all be), as the page has always said.
  const since = visited ? o.changes.filter((e) => e.at > visited && e.by !== o.uid) : []
  // The read stopped before reaching this person's visit: what they missed goes further back than was read.
  const oldestRead = o.changes.length ? o.changes[o.changes.length - 1].at : Infinity
  const lines = sinceLines(since)
  const done = doneCols([...o.decks])
  const mine = o.tasks
    .filter((t) => t.assignee === o.uid && !isFinished(t, done))
    .sort((a, b) => byDue(a.due, b.due) || (b.givenAt ?? 0) - (a.givenAt ?? 0))
  return {
    wid: o.wid,
    at: o.now,
    ...(visited !== undefined && { visited }),
    ...(o.reads?.tasks !== undefined && { tasksSeen: o.reads.tasks }),
    moved: lines.slice(0, GLANCE_MOVED_MAX).map((l) => ({ ...l, ...(o.names[l.by] && { name: o.names[l.by] }) })),
    cut: lines.length > GLANCE_MOVED_MAX || (!!o.full && !!visited && oldestRead > visited),
    talk: talkSince(o.threads ?? [], o.reads?.seen, o.uid, visited),
    tasks: mine.slice(0, GLANCE_TASKS_MAX).map((t) => ({ id: t.id, title: t.title, pieceId: t.pieceId, ...(t.due && { due: t.due }), ...(t.givenAt !== undefined && { givenAt: t.givenAt }), ...(t.givenBy && { givenBy: t.givenBy }) })),
    more: mine.length > GLANCE_TASKS_MAX,
    asking: o.owner ? o.asking : 0,
    picture: o.picture && typeof o.picture.pieces === 'string' && typeof o.picture.cards === 'string' ? { at: o.picture.at ?? 0, n: o.picture.n ?? 0, pieces: o.picture.pieces, cards: o.picture.cards } : null,
  }
}

// What a glance says, its making time aside, as one string: the server keeps a hash of it beside the glance and writes
// a new one only when it changed (made by this code, its keys come in one order; read back from Firestore they may not).
export const glanceKey = (g: Glance) => JSON.stringify({ ...g, at: 0 })
