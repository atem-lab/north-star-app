// What the agent says without being asked (D-535, docs/specs/agent-live.md §7): what it noticed and nobody answered or put
// off here, a gentle objection as a card is called settled with nothing behind it, and the note of the morning. All by
// plain code: no model, no key, never in the way (eyes on a card and one line by the orb).
import { useEffect, useMemo, useRef, useState } from 'react'
import { create } from 'zustand'
import { useAuth } from '../../data/auth'
import { KEY, keepLocal, readLocalJson } from '../../state/local'
import { useWhole } from '../../state/whole'
import { useWs } from '../../views/workspace/canvas/context'
import { today } from '../../model/tasks'
import { noticed, type Notice } from '../notice'
import { morningNote, type Morning } from '../morning'
import { useAgent } from './agentStore'

const HUSHED_KEPT = 80
const hushedKey = (wid: string) => `${KEY.agentHushed}:${wid}`
const morningKey = (wid: string) => `${KEY.agentMorning}:${wid}`

const useHushed = create<{ wid: string; ids: string[] }>(() => ({ wid: '', ids: [] }))
// Answered, or put off: not said again here until it changes (its id does then).
export function hush(id: string) {
  const { wid, ids } = useHushed.getState()
  const now = [...ids.filter((x) => x !== id), id].slice(-HUSHED_KEPT)
  useHushed.setState({ ids: now })
  keepLocal(hushedKey(wid), JSON.stringify(now))
}

// What it noticed and still has to say.
export function useNoticed(): Notice[] {
  const ws = useWs()
  const { wid, ids } = useHushed()
  useEffect(() => {
    if (ws.wid && wid !== ws.wid) useHushed.setState({ wid: ws.wid, ids: readLocalJson<string[]>(hushedKey(ws.wid), []) })
  }, [ws.wid, wid])
  return useMemo(() => (wid === ws.wid ? noticed(ws).filter((n) => !ids.includes(n.id)) : []), [ws, wid, ids])
}

// A card called settled just now with nothing behind it: said once, as it happens. What was so on opening isn't news.
const SAID_MS = 14_000 // tokens-ok: long enough to read a line and reach the orb
export function useObjection(): Notice | null {
  const ws = useWs()
  const whole = useWhole()
  const bold = useMemo(() => (whole ? ws.cards.filter((c) => c.validation === 'validated' && !ws.evidence.some((e) => e.nodeId === c.id && e.stance === 'supports')).map((c) => c.id) : null), [ws.cards, ws.evidence, whole])
  const was = useRef<{ wid: string; ids: string[] } | null>(null)
  const [card, setCard] = useState<string | null>(null)
  useEffect(() => {
    if (!bold) return
    const before = was.current?.wid === ws.wid ? was.current.ids : null
    was.current = { wid: ws.wid, ids: bold }
    const fresh = before && bold.find((id) => !before.includes(id))
    if (fresh) setCard(fresh)
    else setCard((c) => (c && bold.includes(c) ? c : null))
  }, [bold, ws.wid])
  useEffect(() => {
    if (!card) return
    const t = setTimeout(() => setCard(null), SAID_MS)
    return () => clearTimeout(t)
  }, [card])
  const hushed = useHushed((s) => !!card && s.ids.includes(`bold:${card}`))
  return useMemo(() => (card && !hushed ? { id: `bold:${card}`, says: 'Validated? Nothing backs it yet.', cards: [card], ask: 'What would it take to call this validated? Suggest the smallest test.', objection: true } : null), [card, hushed])
}

// The morning's note: once a day in this browser, from when this person was last here.
const useMorningNote = create<{ wid: string; note: Morning | null }>(() => ({ wid: '', note: null }))
export const morningRead = () => useMorningNote.setState({ note: null })
export function useMorning(): Morning | null {
  const ws = useWs()
  const { user } = useAuth()
  const whole = useWhole()
  const log = useAgent((s) => s.log)
  const { wid, note } = useMorningNote()
  const uid = user?.id
  useEffect(() => {
    if (!whole || !log || !uid || wid === ws.wid) return
    const kept = readLocalJson<{ day: string; at: number } | null>(morningKey(ws.wid), null)
    const day = today()
    const due = !!kept && kept.day !== day
    useMorningNote.setState({ wid: ws.wid, note: due ? morningNote({ uid, since: kept.at, today: day, changes: log.changes, names: log.names, tasks: ws.tasks, isCard: (id) => ws.cards.some((c) => c.id === id) }) : null })
    keepLocal(morningKey(ws.wid), JSON.stringify({ day, at: Date.now() }))
  }, [whole, log, uid, wid, ws])
  // When they were last here: as they leave the tab. A tab left open overnight has its morning too.
  useEffect(() => {
    const left = () => {
      if (document.visibilityState === 'visible') return void (readLocalJson<{ day: string } | null>(morningKey(ws.wid), null)?.day !== today() && useMorningNote.setState({ wid: '', note: null }))
      keepLocal(morningKey(ws.wid), JSON.stringify({ day: today(), at: Date.now() }))
    }
    document.addEventListener('visibilitychange', left)
    return () => document.removeEventListener('visibilitychange', left)
  }, [ws.wid])
  return wid === ws.wid ? note : null
}
