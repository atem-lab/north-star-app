// What the workspaces page shows of each workspace without loading it (D-338, docs/specs/workspaces-page.md §3): your
// last visit, its picture, who changed what since, tasks new for you, who's here now. A few reads each, never the
// workspace's content; the writers that keep the visit and the picture up to date from inside a workspace are
// glanceWriters.ts' (they read the workspace's data, so they come with its code, D-451).
//
// The gallery (no Firebase) reads `setDemoGlance`'s made-up values instead; the app never sets them.
import { collection, doc, documentId, limit, orderBy, query, where } from 'firebase/firestore'
import { watchDoc, watchValue } from './reads'
import { ref } from 'firebase/database'
import { useEffect, useState } from 'react'
import { firebase, isDemo } from './firebase'
import { db, realtime } from './store'
import { useDoc, useQuery, type Live } from './hooks'
import type { Member, Piece, Presence, ThreadReads } from './model'
import type { Task } from './tasks'
import { doneCols, isFinished } from '../model/tasks'
import { assignColors, presenceColor } from './presence'
import { changeGroup, fromChangeDoc, type ChangeEntry } from '../model/changeLog'
import { readSummary, type Summary, type SummaryDoc } from '../model/summary'

// ── The gallery's made-up values ──────────────────────────────────────────────────────────────────────────────────
export type DemoGlance = { visited?: number; summary?: Summary | null; since?: ChangeEntry[]; here?: string[]; names?: Record<string, string>; tasks?: MyTask[] }
let demo: Record<string, DemoGlance> = {}
export const setDemoGlance = (by: Record<string, DemoGlance>) => void (demo = by)
const live = <T,>(data: T): Live<T> => ({ data, isLoading: false, error: null })

// ── Your visits ───────────────────────────────────────────────────────────────────────────────────────────────────
// When you were last in each workspace and last looked at your tasks (`threadReads/{you}`), for the page's order.
export type Visit = { visited?: number; tasks?: number }
export function useVisits(wids: readonly string[], uid: string): Live<Record<string, Visit>> {
  const key = wids.join(' ')
  const [state, setState] = useState<Live<Record<string, Visit>>>({ data: {}, isLoading: !isDemo && wids.length > 0, error: null })
  useEffect(() => {
    if (isDemo || !firebase) return setState(live(Object.fromEntries(wids.map((w) => [w, { visited: demo[w]?.visited }]))))
    if (!wids.length) return setState(live({}))
    const got: Record<string, Visit> = {}
    let left = new Set(wids)
    const offs = wids.map((w) =>
      watchDoc(
        doc(db(), 'workspaces', w, 'threadReads', uid),
        (snap) => {
          const d = snap.data() as ThreadReads | undefined
          got[w] = { visited: d?.visited, tasks: d?.tasks }
          left.delete(w)
          setState({ data: { ...got }, isLoading: left.size > 0, error: null })
        },
        () => {
          got[w] = {}
          left.delete(w)
          setState({ data: { ...got }, isLoading: left.size > 0, error: null })
        },
      ),
    )
    return () => {
      offs.forEach((off) => off())
      left = new Set()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, uid])
  return state
}

// ── The picture ───────────────────────────────────────────────────────────────────────────────────────────────────
export function useSummary(wid: string): Live<Summary | null> {
  const got = useDoc<SummaryDoc>(isDemo ? null : `workspaces/${wid}/summary/main`)
  if (isDemo) return live(demo[wid]?.summary ?? null)
  return { ...got, data: readSummary(got.data) }
}

// ── Since you left ────────────────────────────────────────────────────────────────────────────────────────────────
// Others' changes after your visit, newest first: `max` of them. Never
// visited: nothing (it would all be new). `SINCE_MAX` everywhere (D-390: the others' cards say what changed too): a list
// that long was cut, so its counts are at least that (`sinceCut`).
export const SINCE_MAX = 20
export const sinceCut = (list: readonly ChangeEntry[]) => list.length >= SINCE_MAX
export function useSince(wid: string, uid: string, after: number | undefined, max: number): Live<ChangeEntry[]> {
  const got = useQuery<Record<string, unknown>>(
    !isDemo && after ? query(collection(db(), 'workspaces', wid, 'changes'), where('at', '>', after), orderBy('at', 'desc'), limit(max)) : null,
    `${wid}/changes/since/${after}/${max}`,
  )
  if (isDemo) return live(demo[wid]?.since ?? [])
  const list = got.data.map(({ id, ...d }) => fromChangeDoc(id, d)).filter((e): e is ChangeEntry => !!e && e.by !== uid)
  return { ...got, data: list }
}

// What one person did, for the page's lines: how many things of each kind (changeGroup: cards, texts, tasks…) they
// touched, each thing once however often it changed (the log holds no text, D-312). A card's place on a plane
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

// Names for those lines: the people list's entries for just these people (≤ 10 a query).
export function useNames(wid: string, uids: readonly string[]): Record<string, string> {
  const ids = [...new Set(uids)].slice(0, 10)
  const got = useQuery<Member>(!isDemo && ids.length ? query(collection(db(), 'workspaces', wid, 'members'), where(documentId(), 'in', ids)) : null, `${wid}/members/in/${ids.join(',')}`)
  if (isDemo) return demo[wid]?.names ?? {}
  return Object.fromEntries(got.data.map((m) => [m.id, m.name]))
}

// ── Yours to do ───────────────────────────────────────────────────────────────────────────────────────────────────
// The tasks given to you that aren't finished, for the page's list of what waits for you and each tile's `new for you`
// (D-480, model/tasks' `newForYou`): each deck's finished columns read from the decks themselves (their ids, ≤ 10 a query).
// Nothing until the decks are read, so a finished task never shows for a moment.
export type MyTask = { id: string; title: string; due?: string; pieceId: string; givenAt?: number; givenBy?: string }
const DECKS_MAX = 10
export function useMyTasks(wid: string, uid: string): MyTask[] {
  const got = useQuery<Task>(!isDemo ? query(collection(db(), 'workspaces', wid, 'tasks'), where('assignee', '==', uid)) : null, `${wid}/tasks/mine/${uid}`)
  const decks = [...new Set(got.data.map((t) => t.pieceId))].sort().slice(0, DECKS_MAX)
  const pieces = useQuery<Piece>(!isDemo && decks.length ? query(collection(db(), 'workspaces', wid, 'pieces'), where(documentId(), 'in', decks)) : null, `${wid}/pieces/in/${decks.join(',')}`)
  if (isDemo) return demo[wid]?.tasks ?? []
  if (got.isLoading || (decks.length && pieces.isLoading)) return []
  const done = doneCols(pieces.data)
  return got.data
    .filter((t) => !isFinished(t, done))
    .map((t) => ({ id: t.id, title: t.title, due: t.due, pieceId: t.pieceId, givenAt: t.givenAt, givenBy: t.givenBy }))
}

// ── Here now ──────────────────────────────────────────────────────────────────────────────────────────────────────
// Members in it now (RTDB presence, D-065): not you, not away (D-331), heard from within a minute. Each with the colour
// they have in there (by join order among everyone in it, D-067), stored dark: draw it with `themeAccent`.
export type Here = { uid: string; name: string; color: string }
const HERE_STALE_MS = 60_000
export function useHereNow(wid: string, memberIds: readonly string[], uid: string): Here[] {
  const [here, setHere] = useState<Here[]>([])
  const key = memberIds.join(' ')
  useEffect(() => {
    if (isDemo) return setHere((demo[wid]?.here ?? []).map((name) => ({ uid: name, name, color: presenceColor(name) })))
    const rtdb = realtime
    if (!rtdb) return
    const members = new Set(key.split(' '))
    return watchValue(
      ref(rtdb, `presence/${wid}`),
      (snap) => {
        const all = (snap.val() as Record<string, Presence & { away?: boolean }> | null) ?? {}
        const now = Date.now()
        const inIt = Object.entries(all).filter(([id, p]) => members.has(id) && now - (p.ts ?? 0) < HERE_STALE_MS)
        const colors = assignColors(inIt.map(([id, p]) => ({ uid: id, since: (p as { since?: number }).since })))
        setHere(inIt.filter(([id, p]) => id !== uid && !p.away).map(([id, p]) => ({ uid: id, name: p.name, color: colors.get(id) ?? presenceColor(id) })))
      },
      () => setHere([]),
    )
  }, [wid, key, uid])
  return here
}
