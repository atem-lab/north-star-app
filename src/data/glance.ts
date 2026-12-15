// What the workspaces page shows of each workspace without loading it (D-338, D-480; docs/specs/glance.md): one
// listener on your glances (`users/{you}/glance`), which the server makes from each workspace (functions'
// refreshGlance, model/glance.ts), never the workspace's content; and who's in one now (RTDB presence), live, only for
// the tiles on screen. The writers that keep your visit and the picture up to date from inside a workspace are
// glanceWriters.ts' (they come with its code, D-451).
//
// The gallery (no Firebase) reads `setDemoGlance`'s made-up values instead; the app never sets them.
import { collection, query } from './backend/firestore'
import { watchValue } from './reads'
import { ref } from './backend/database'
import { useEffect, useMemo, useState } from 'react'
import { callFunction, isDemo } from './firebase'
import { noted } from '../state/loads'
import { db, realtime } from './store'
import { useQuery, type Live } from './hooks'
import type { Presence } from './model'
import { assignColors, presenceColor } from './presence'
import type { ChangeEntry } from '../model/changeLog'
import type { SummaryDoc } from '../model/summary'
import { makeGlance, type Glance, type MyTask } from '../model/glance'

// ── The gallery's made-up values: made into glances with the server's own code ──────────────────────────────────
export type DemoGlance = { visited?: number; tasksSeen?: number; summary?: SummaryDoc | null; since?: ChangeEntry[]; here?: string[]; names?: Record<string, string>; tasks?: MyTask[]; asking?: number; threads?: NonNullable<Parameters<typeof makeGlance>[0]['threads']> }
let demo: Record<string, DemoGlance> = {}
export const setDemoGlance = (by: Record<string, DemoGlance>) => void (demo = by)
export const demoGlance = (wid: string, d: DemoGlance | undefined = demo[wid]): Glance =>
  makeGlance({
    wid,
    uid: 'demo',
    now: Date.now(),
    reads: { visited: d?.visited, tasks: d?.tasksSeen },
    changes: [...(d?.since ?? [])].sort((a, b) => b.at - a.at),
    threads: d?.threads ?? [],
    names: d?.names ?? {},
    tasks: (d?.tasks ?? []).map((t) => ({ ...t, assignee: 'demo', col: 'todo' })),
    decks: [],
    owner: true,
    asking: d?.asking ?? 0,
    picture: d?.summary ?? null,
  })

// ── Your glances: one listener for every workspace ───────────────────────────────────────────────────────────────
// By workspace. One missing (the first opening after the server began making them, a workspace just joined) is
// asked for once (`useGlanceAsk` in the page) and shows soft until it comes.
export function useGlances(uid: string, wids: readonly string[]): Live<Record<string, Glance>> {
  const got = useQuery<Glance>(isDemo ? null : query(collection(db(), 'users', uid, 'glance')), `users/${uid}/glance`)
  const key = wids.join(' ')
  return useMemo(() => {
    if (isDemo) return { data: Object.fromEntries(wids.map((w) => [w, demoGlance(w)])), isLoading: false, error: null }
    return { ...got, data: Object.fromEntries(got.data.map(({ id, ...g }) => [id, { ...g, wid: id }])) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [got, key])
}

// ── Here now ──────────────────────────────────────────────────────────────────────────────────────────────────────
// Members in it now (RTDB presence, D-065): not you, not away (D-331), heard from within a minute. Each with the colour
// they have in there (by join order among everyone in it, D-067), stored dark: draw it with `themeAccent`. Listened to
// only while `on` (its tile on screen): presence moves every few seconds, too often to go through the server.
export type Here = { uid: string; name: string; color: string }
const HERE_STALE_MS = 60_000
export function useHereNow(wid: string, memberIds: readonly string[], uid: string, on = true): Here[] {
  const [here, setHere] = useState<Here[]>([])
  const key = memberIds.join(' ')
  useEffect(() => {
    if (isDemo) return setHere((demo[wid]?.here ?? []).map((name) => ({ uid: name, name, color: presenceColor(name) })))
    const rtdb = realtime
    if (!rtdb || !on) return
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
  }, [wid, key, uid, on])
  return here
}

// ── A glance not made yet: asked for once ─────────────────────────────────────────────────────────────────────────
// The server makes a glance when something in its workspace changes; one nobody changed since it began, or one you
// just joined, has none yet. Once the glances are in, those missing are asked for (each once in this tab); until they
// come their tiles stay soft. Gives back the ones the asking failed for: their tiles say so (D-453: a failure stays).
const asked = new Set<string>()
export function useGlanceAsk(glances: Live<Record<string, Glance>>, wids: readonly string[]): ReadonlySet<string> {
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set())
  const missing = glances.isLoading || isDemo ? [] : wids.filter((w) => !glances.data[w] && !asked.has(w))
  const key = missing.join(' ')
  useEffect(() => {
    if (!missing.length) return
    const these = [...missing]
    for (const w of these) asked.add(w)
    void callFunction('glanceMe', { wids: these }, "Your workspaces' news couldn't be fetched.").catch((e) => {
      noted('asking for the workspaces page’s glances')(e)
      // Asked again on the next opening of the page.
      for (const w of these) asked.delete(w)
      setFailed((f) => new Set([...f, ...these]))
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return failed
}

// Your last visit and your tasks' look, as the page's order and the field's rows read them (from your glances).
export type Visit = { visited?: number; tasks?: number }
