// A recording being made in this tab (D-519, docs/specs/media.md §8d): asked for from the canvas's `+` or Docs, then at
// the foot until it is safely up (RecordBar.tsx). What records is fetched on the first press (recorder.ts).
// `useOfferKept`: one this browser still holds (the tab crashed or was closed, the upload failed) is offered when its
// maker opens that workspace again.
import { useEffect } from 'react'
import { create } from 'zustand'
import { KEY, readLocalJson } from '../../../state/local'
import { useHistory } from '../../../data/history'
import { recorder } from './documents.parts'

export type Who = { uid: string; name: string }
// Where it goes when it is stopped: on the canvas, shared at once; or into Docs (the folder open there), private.
export type Goes = { to: 'canvas' } | { to: 'docs'; folder?: string | null }
// One this browser holds: whose, and where it was going.
export type Kept = { id: string; wid: string; uid: string; goes: Goes; mime: string; startedAt: number }

type Recording = {
  // off; asking for the microphone; on; paused; sending (stopped, going up); sent (in, its name still open to be
  // typed); kept (only in this browser: `why` when its upload failed); refused (no microphone).
  phase: 'off' | 'asking' | 'on' | 'paused' | 'sending' | 'sent' | 'kept' | 'refused'
  goes: Goes
  seconds: number
  // How loud it was lately, 0 to 100.
  levels: number[]
  title: string
  why?: string
  // Its document, once it's up.
  docId?: string
  kept?: Kept
  // Said over its row: the first one ever in this browser, ten minutes before its end, why it stopped by itself.
  first?: boolean
  soon?: boolean
  ended?: string
}
export const NOTHING: Recording = { phase: 'off', goes: { to: 'docs' }, seconds: 0, levels: [], title: '', why: undefined, docId: undefined, kept: undefined, first: false, soon: false, ended: undefined }
export const useRecording = create<Recording>(() => NOTHING)

export const keptHere = () => readLocalJson<Kept[]>(KEY.recordingsKept, [])

const NOT_HERE = 'What records couldn’t be fetched. Try again.'
export function record(wid: string, who: Who, goes: Goes) {
  const { phase } = useRecording.getState()
  if (phase === 'asking' || phase === 'on' || phase === 'paused' || phase === 'sending') return
  void recorder.load().then(
    (m) => m.start(wid, who, goes),
    () => useHistory.getState().say(NOT_HERE),
  )
}

export function useOfferKept(wid: string, uid: string | undefined) {
  const off = useRecording((s) => s.phase === 'off')
  useEffect(() => {
    if (!off || !uid) return
    const mine = keptHere().find((k) => k.wid === wid && k.uid === uid)
    if (mine) void recorder.load().then((m) => m.offer(mine), () => {})
  }, [wid, uid, off])
}
