// What a workspace writes for the workspaces page to show without loading it (D-338, glance.ts reads them): that you
// are in it, and its picture. From inside a workspace only, so they come with its code and the page stays light (D-451).
import { doc } from './backend/firestore'
import { noted } from '../state/loads'
import { putDoc } from './writes'
import { markReads } from './threads'
import { fetchDoc } from './reads'
import { useEffect, useRef } from 'react'
import { firebase, isDemo } from './firebase'
import { db } from './store'
import type { WorkspaceData } from './workspaceData'
import { piecesOn } from './canvases'
import { MAIN } from '../model/canvases'
import { makeSummary, type SummaryDoc } from '../model/summary'

// ── Your visits ───────────────────────────────────────────────────────────────────────────────────────────────────
// You're in it now: written on open and on leaving (a hidden tab, closing it, going elsewhere), in your read marks.
function markVisited(wid: string) {
  const user = firebase?.auth.currentUser
  if (!user || isDemo) return
  markReads(wid, user.uid, { visited: Date.now() }).catch(noted('marking when you were last here'))
}
export function useMarkVisits(wid: string) {
  useEffect(() => {
    markVisited(wid)
    const leave = () => markVisited(wid)
    const onHide = () => document.hidden && leave()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', leave)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', leave)
      leave()
    }
  }, [wid])
}

// ── The picture ───────────────────────────────────────────────────────────────────────────────────────────────────
// Kept up to date by owners and editors from what their browser has loaded: when it differs from the last written,
// at most every 5 minutes, and once on leaving (a hidden tab, closing it, going elsewhere). Viewers never write it.
const SUMMARY_EVERY_MS = 5 * 60_000
const SUMMARY_CHECK_MS = 60_000
function summaryOf(data: WorkspaceData) {
  const first = data.canvases[0]?.id ?? MAIN
  const pieces = [...piecesOn(first, data.pieces, data.spots)].sort((a, b) => a.createdAt - b.createdAt)
  return makeSummary(pieces, data.cards, data.places)
}
export function useSummaryWriter(wid: string, data: WorkspaceData, loading: boolean, editor: boolean) {
  const latest = useRef(data)
  latest.current = data
  useEffect(() => {
    const user = firebase?.auth.currentUser
    if (!editor || loading || !user || isDemo) return
    let written = ''
    let writtenAt = 0
    const keyOf = (s: ReturnType<typeof summaryOf>) => `${s.pieces}|${s.cards}`
    const write = (force: boolean) => {
      const s = summaryOf(latest.current)
      const key = keyOf(s)
      if (key === written || (!force && Date.now() - writtenAt < SUMMARY_EVERY_MS)) return
      written = key
      writtenAt = Date.now()
      const d: SummaryDoc = { by: user.uid, at: Date.now(), ...s }
      putDoc(doc(db(), 'workspaces', wid, 'summary', 'main'), d).catch(noted("writing the workspace's picture"))
    }
    // What's there already: written now when this browser's differs (a workspace nobody pictured yet, or changed).
    fetchDoc(doc(db(), 'workspaces', wid, 'summary', 'main'))
      .then((snap) => {
        const was = snap.data() as SummaryDoc | undefined
        if (was) ((written = `${was.pieces}|${was.cards}`), (writtenAt = was.at))
        write(true)
      })
      .catch(noted("reading the workspace's picture"))
    const timer = window.setInterval(() => write(false), SUMMARY_CHECK_MS)
    const onHide = () => document.hidden && write(true)
    const leave = () => write(true)
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', leave)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', leave)
      leave()
    }
  }, [wid, editor, loading])
}
