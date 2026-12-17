// Live Firestore subscriptions as React state.
import { collection, doc, documentId, endBefore, limit, onSnapshot, orderBy, query, startAt, type Query, type QueryConstraint, type QuerySnapshot } from './backend/firestore'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { firebase } from './firebase'
import { db } from './store'
import { loadBegan } from '../state/loads'
import { faultyListen } from '../situations/faults'
import { sourceListen, sourceNow, type Live, type Start } from './live'

export type WithId<T> = T & { id: string }

export type { Live } from './live'

// Stable answers for a read that isn't asked for (no query, no path): nothing, and not waiting.
const NO_LIST: Live<never[]> = { data: [], isLoading: false, error: null }
const NO_DOC: Live<null> = { data: null, isLoading: false, error: null }
const EMPTY: never[] = []
const never = () => () => {}

// One source read as React state (live.ts): whoever reads the same key shares its listener and its answer.
function useSource<T>(key: string | null, initial: T, start: Start<T> | null, none: Live<T>): Live<T> {
  const on = key !== null && start !== null
  const startRef = useRef(start)
  startRef.current = start
  const subscribe = useCallback((changed: () => void) => (on ? sourceListen<T>(key, initial, (set, fail) => startRef.current!(set, fail), changed) : never()), [key, on]) // eslint-disable-line react-hooks/exhaustive-deps
  return useSyncExternalStore(subscribe, () => (on ? sourceNow<T>(key, initial) : none))
}

// A query's documents as a list, each that didn't change since `last` (the list before, by id) keeping its object, so
// what's drawn from it stays memoised: one card's title changing makes one new object, not one per doc in its
// collection. Gives the list and the map for the next answer.
function keptDocs<T>(snap: QuerySnapshot, last: Map<string, WithId<T>>): [WithId<T>[], Map<string, WithId<T>>] {
  const changed = new Set(snap.docChanges().map((c) => c.doc.id))
  const next = new Map<string, WithId<T>>()
  const list = snap.docs.map((d) => {
    const kept = last.get(d.id)
    const v = kept && !changed.has(d.id) ? kept : { ...(d.data() as T), id: d.id }
    next.set(d.id, v)
    return v
  })
  return [list, next]
}

// `key` names the query: two calls with the same key are the same query, and share one listener.
export function useQuery<T>(q: Query | null, key: string): Live<WithId<T>[]> {
  return useSource<WithId<T>[]>(
    q ? `q:${key}` : null,
    EMPTY,
    q &&
      ((set, fail) => {
        let last = new Map<string, WithId<T>>()
        return onSnapshot(
          q,
          (snap) => {
            const [list, next] = keptDocs<T>(snap, last)
            last = next
            set(list, { docs: snap.size, cache: snap.metadata.fromCache })
          },
          fail,
        )
      }),
    NO_LIST,
  )
}

// Without Firebase (the onboarding's demo realm, D-315; no config) there's no doc: null, not loading.
export function useDoc<T>(path: string | null): Live<WithId<T> | null> {
  const on = !!path && !!firebase
  return useSource<WithId<T> | null>(
    on ? `d:${path}` : null,
    null,
    on
      ? (set, fail) =>
          onSnapshot(
            doc(db(), path),
            (snap) => set(snap.exists() ? { ...(snap.data() as T), id: snap.id } : null, { docs: snap.exists() ? 1 : 0, cache: snap.metadata.fromCache }),
            fail,
          )
      : null,
    NO_DOC,
  )
}

// A whole subcollection of a workspace, e.g. useWorkspaceCollection<Idea>(wid, 'ideas').
export function useWorkspaceCollection<T>(wid: string, name: string, ...constraints: QueryConstraint[]) {
  return useQuery<T>(query(collection(db(), 'workspaces', wid, name), ...constraints), `${wid}/${name}`)
}

// The same while `on`; otherwise no listener, an empty list and nothing waited for (a collection a workspace no longer
// keeps, D-499 phase 2).
export function useWorkspaceCollectionWhen<T>(wid: string, name: string, on: boolean) {
  return useQuery<T>(on ? query(collection(db(), 'workspaces', wid, name)) : null, `${wid}/${name}`)
}

// A big collection read in pieces (D-458, docs/specs/loads.md §6): the Firestore client takes each answer in one go on
// the page's own thread, about a seventh of a millisecond a document, so 3,400 matrix cells in one answer hold the page
// still for near half a second. Read as many small listeners, each over a stretch of document ids, every answer is a
// short piece of work and the page answers the person in between.
// `cuts`: ids in order; the stretches are everything before the first, between each two, and from the last on, so no
// document is left out whatever the cuts are. A few stretches are asked for at a time, the next when one has answered.
// Stretches that stay when `cuts` change keep their listeners.
const RANGES_AT_ONCE = 8
type Range<T> = { lo: string | null; hi: string | null; list: WithId<T>[] | null; off: (() => void) | null }

export function useRanged<T>(wid: string, name: string, cuts: readonly string[], on: boolean): Live<WithId<T>[]> {
  const ranges = useRef(new Map<string, Range<T>>())
  const [, redraw] = useState(0)
  const [error, setError] = useState<Error | null>(null)
  const key = `${wid}/${name}|${cuts.join('|')}`
  useEffect(() => {
    if (!on) return
    const all = ranges.current
    // In the order Firestore keeps ids, each once: whatever is given, the stretches then cover every id exactly once.
    const edges = [null, ...[...new Set(cuts)].sort(), null]
    const want = new Map<string, Range<T>>()
    for (let i = 0; i < edges.length - 1; i++) {
      const id = `${edges[i] ?? ''}|${edges[i + 1] ?? ''}`
      want.set(id, all.get(id) ?? { lo: edges[i], hi: edges[i + 1], list: null, off: null })
    }
    // Stretches no longer asked for let go; the rest stay as they are.
    for (const [id, r] of all) if (!want.has(id)) r.off?.()
    ranges.current = want
    let over = false
    const startMore = () => {
      if (over) return
      let open = [...want.values()].filter((r) => r.off && !r.list).length
      for (const [id, r] of want) {
        if (open >= RANGES_AT_ONCE) break
        if (r.off) continue
        open++
        let last = new Map<string, WithId<T>>()
        const what = `${wid}/${name} [${id}]`
        const answered = loadBegan('source', what)
        const failed = (e: Error) => (answered({ failed: true }), setError(e))
        const go = () => onSnapshot(
          query(collection(db(), 'workspaces', wid, name), orderBy(documentId()), ...(r.lo ? [startAt(r.lo)] : []), ...(r.hi ? [endBefore(r.hi)] : [])),
          (snap) => {
            answered({ docs: snap.size, cache: snap.metadata.fromCache })
            const first = !r.list
            const [list, next] = keptDocs<T>(snap, last)
            r.list = list
            last = next
            redraw((n) => n + 1)
            // The next stretches after this one has had its turn on the screen.
            if (first) setTimeout(startMore, 0)
          },
          failed,
        )
        // In dev through the faults (situations.md §3), under the name it is counted by.
        r.off = import.meta.env.DEV ? faultyListen(what, go, failed) : go()
      }
    }
    startMore()
    return () => void (over = true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, on])
  // Gone for good: every listener lets go.
  useEffect(
    () => () => {
      for (const r of ranges.current.values()) r.off?.()
      ranges.current = new Map()
    },
    [wid, name],
  )
  const now = [...ranges.current.values()]
  const here = on && now.length > 0 && now.every((r) => r.list)
  // One list of them all, in the order of their ids; the same list while no stretch changed.
  const lists = now.map((r) => r.list)
  const kept = useRef<{ from: (WithId<T>[] | null)[]; data: WithId<T>[] }>({ from: [], data: [] })
  if (kept.current.from.length !== lists.length || lists.some((l, i) => l !== kept.current.from[i])) kept.current = { from: lists, data: lists.flatMap((l) => l ?? []) }
  return { data: kept.current.data, isLoading: !here && !error, error }
}

export type Paged<T> = Live<WithId<T>[]> & { hasMore: boolean; more: () => void; loadingMore: boolean }

type Streams<T> = { key: string; n: number; docs: (WithId<T>[] | null)[]; fresh: boolean[]; error: Error | null }

// Live pages of one or more queries merged into one list (D-098): the reports you may see are two queries (shared, yours),
// the usage log two for an owner. Each is ordered by `field` and limited to pages × `size`; `more()` raises the limit,
// keeping what's on screen until the bigger pages arrive. Rows past the point where a full query may still hold older
// ones are held back, so the merged list never skips any.
export function usePaged<T>(queries: (Query | null)[], key: string, field: string, dir: 'asc' | 'desc', size = 20): Paged<T> {
  const [pages, setPages] = useState(1)
  const [shownKey, setShownKey] = useState(key)
  // A new set of queries starts again from one page.
  if (shownKey !== key) {
    setShownKey(key)
    setPages(1)
  }
  const n = pages * size
  const live = queries.filter((q): q is Query => !!q)
  const [streams, setStreams] = useState<Streams<T>>({ key: '', n: 0, docs: [], fresh: [], error: null })

  useEffect(() => {
    setStreams((s) => {
      // Same queries, more rows: keep the old rows until each query answers again.
      const keep = s.key === key && s.docs.length === live.length
      return { key, n, docs: keep ? [...s.docs] : live.map(() => null), fresh: live.map(() => false), error: null }
    })
    const offs = live.map((q, i) => {
      const what = `${key}#${i}`
      const answered = loadBegan('source', what)
      const failed = (error: Error) => (answered({ failed: true }), setStreams((s) => ({ ...s, error })))
      const go = () => onSnapshot(
        query(q, orderBy(field, dir), limit(n)),
        (snap) => (
          answered({ docs: snap.size, cache: snap.metadata.fromCache }),
          setStreams((s) => {
            const docs = [...s.docs]
            const fresh = [...s.fresh]
            docs[i] = snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }))
            fresh[i] = true
            return { ...s, docs, fresh }
          })
        ),
        failed,
      )
      // In dev through the faults (situations.md §3), under the name it is counted by.
      return import.meta.env.DEV ? faultyListen(what, go, failed) : go()
    })
    return () => offs.forEach((off) => off())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, n])

  return useMemo(() => {
    const lists = streams.key === key ? streams.docs.filter((d): d is WithId<T>[] => !!d) : []
    const ready = streams.key === key && streams.n === n && streams.fresh.length === live.length && streams.fresh.every(Boolean)
    const value = (d: WithId<T>) => (d as Record<string, unknown>)[field] as number | string
    const before = (a: number | string, b: number | string) => (dir === 'desc' ? a > b : a < b)
    const byId = new Map<string, WithId<T>>()
    for (const l of lists) for (const d of l) byId.set(d.id, d)
    let data = [...byId.values()].sort((a, b) => (before(value(a), value(b)) ? -1 : before(value(b), value(a)) ? 1 : 0))
    // A full page may hide older rows behind its last one: show nothing past the earliest such edge.
    const limitNow = streams.n || n
    const full = lists.filter((l) => l.length >= limitNow)
    if (full.length) {
      const edge = full.map((l) => value(l[l.length - 1])).reduce((a, b) => (before(a, b) ? a : b))
      data = data.filter((d) => !before(edge, value(d)))
    }
    const waiting = !ready && !streams.error && live.length > 0
    return {
      data,
      isLoading: waiting && data.length === 0,
      loadingMore: waiting && data.length > 0,
      error: streams.error,
      hasMore: full.length > 0,
      more: () => setPages((p) => p + 1),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streams, key, n, field, dir])
}
