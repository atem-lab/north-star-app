// A source (D-458, docs/specs/loads.md): something read live from a server, known by its key. Whoever reads the same
// key shares one listener and one answer: the first to ask starts it, the last to leave stops it, and one that comes
// while it is already answered has the answer at once, with no wait drawn. Every source says the same three things:
// still waiting, here, or failed (and why). Each listener started is written to the loads list (state/loads.ts), so
// what a moment reads is measured where it is read.
// The query hooks (hooks.ts: useQuery, useDoc) are built on this; nothing here knows Firestore.
import { loadBegan } from '../state/loads'
import { faultyListen } from '../situations/faults'

export type Live<T> = { data: T; isLoading: boolean; error: Error | null }

// What starts the listener: it calls `set` with each answer (`from`: how many documents, the cache's or the server's,
// for the measure) or `fail`, and gives back what stops it.
export type Start<T> = (set: (data: T, from?: { docs?: number; cache?: boolean }) => void, fail: (e: Error) => void) => () => void

type Entry<T> = { live: Live<T>; initial: T; subs: Set<() => void>; off: (() => void) | null; stopping: ReturnType<typeof setTimeout> | null }
const entries = new Map<string, Entry<unknown>>()

function entryOf<T>(key: string, initial: T): Entry<T> {
  let e = entries.get(key) as Entry<T> | undefined
  if (!e) entries.set(key, (e = { live: { data: initial, isLoading: true, error: null }, initial, subs: new Set(), off: null, stopping: null }) as Entry<unknown>)
  return e
}

// The source's answer as it is now (waiting, with `initial`, until its listener has answered).
export function sourceNow<T>(key: string, initial: T): Live<T> {
  return entryOf(key, initial).live
}

// Listens to the source; `changed` is called when its answer changes. Gives back what lets go of it.
export function sourceListen<T>(key: string, initial: T, start: Start<T>, changed: () => void): () => void {
  const e = entryOf(key, initial)
  e.subs.add(changed)
  if (e.stopping) (clearTimeout(e.stopping), (e.stopping = null))
  if (!e.off) {
    const answered = loadBegan('source', key)
    const tell = (live: Live<T>) => {
      // Stopped meanwhile (an answer on its way): nobody is listening.
      if (entries.get(key) !== e) return
      e.live = live
      for (const s of [...e.subs]) s()
    }
    const failed = (error: Error) => (answered({ failed: true }), tell({ data: e.initial, isLoading: false, error }))
    const go = () => start((data, from) => (answered(from), tell({ data, isLoading: false, error: null })), failed)
    // In dev through the faults (situations.md §3), under the key it is counted by.
    e.off = import.meta.env.DEV ? faultyListen(key, go, failed) : go()
  }
  return () => {
    e.subs.delete(changed)
    if (e.subs.size || e.stopping) return
    // Not at once: one that leaves and comes back in the same breath (a list drawn again, dev's double mount) keeps
    // the listener and its answer.
    e.stopping = setTimeout(() => {
      e.stopping = null
      if (e.subs.size) return
      e.off?.()
      entries.delete(key)
    }, 0)
  }
}

// Dev and tests: the keys listened to now.
export const sourcesNow = () => [...entries].filter(([, e]) => e.off).map(([k]) => k)
