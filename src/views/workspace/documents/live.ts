// The sites live on this canvas (D-518, docs/specs/media.md §8c), by their pieces: drawn instead of their cards, at most
// LIVE_MAX (the oldest goes still), and the one in use, which has the pointer and the keys. This tab's alone: never
// written, never shown to others. A site can be kept live (D-532): it comes live by itself whenever it's on the screen,
// in this browser alone, until `still` lets it go.
import { create } from 'zustand'
import { KEY, keepLocal, readLocalJson } from '../../../state/local'

const LIVE_MAX = 3
// The most kept in this browser, the oldest forgotten first.
const KEPT_MAX = 30

export const useLive = create<{ live: string[]; inUse: string | null; kept: string[] }>(() => ({ live: [], inUse: null, kept: readLocalJson<string[]>(KEY.liveKept, []) }))

// Under this many px wide on the screen it's too small to use where it is: a site's page; a video's player, which a
// short a column wide is (YouTube's own player asks 200).
const USE_MIN = 320
const PLAY_MIN = 200

const withLive = (live: string[], id: string) => [...live.filter((x) => x !== id), id].slice(-LIVE_MAX)
export const putInUse = (id: string) => useLive.setState((s) => ({ live: withLive(s.live, id), inUse: id }))
// Used where it stands, or opened beside the canvas when it's too small there (D-534).
export const openLive = (id: string, shownW: number, focus: () => void, video = false) => (shownW < (video ? PLAY_MIN : USE_MIN) ? focus() : putInUse(id))
// The pointer and the keys back to the canvas; it stays live.
export const letGo = (id: string) => useLive.setState((s) => (s.inUse === id ? { inUse: null } : s))
const keepKept = (kept: string[]) => (keepLocal(KEY.liveKept, kept.length ? JSON.stringify(kept) : null), kept)
// Back to its card; kept, it's let go too (else it would come live again at once).
export const goStill = (id: string) =>
  useLive.setState((s) => (s.live.includes(id) || s.kept.includes(id) ? { live: s.live.filter((x) => x !== id), inUse: s.inUse === id ? null : s.inUse, kept: s.kept.includes(id) ? keepKept(s.kept.filter((x) => x !== id)) : s.kept } : s))
// Off the screen it goes still, kept or not; on it again, a kept one comes back by itself.
export const offScreen = (id: string) => useLive.setState((s) => (s.live.includes(id) ? { live: s.live.filter((x) => x !== id), inUse: s.inUse === id ? null : s.inUse } : s))
// Only into room: a kept one never sends another still (two kept would take each other's place for ever).
export const wake = (id: string) => useLive.setState((s) => (s.kept.includes(id) && !s.live.includes(id) && s.live.length < LIVE_MAX ? { live: [...s.live, id] } : s))
// Kept live, or not; kept, it's live now, the pointer still the canvas's.
export const keepLive = (id: string, on: boolean) =>
  useLive.setState((s) => (on ? { kept: keepKept([...s.kept.filter((x) => x !== id), id].slice(-KEPT_MAX)), live: withLive(s.live, id) } : { kept: keepKept(s.kept.filter((x) => x !== id)) }))
