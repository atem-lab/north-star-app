// The sites live on this canvas (D-518, docs/specs/media.md §8c), by their pieces: drawn instead of their cards, at most
// LIVE_MAX (the oldest goes still), and the one in use, which has the pointer and the keys. This tab's alone: never
// written, never shown to others.
import { create } from 'zustand'

const LIVE_MAX = 3

export const useLive = create<{ live: string[]; inUse: string | null }>(() => ({ live: [], inUse: null }))

export const putInUse = (id: string) => useLive.setState((s) => ({ live: [...s.live.filter((x) => x !== id), id].slice(-LIVE_MAX), inUse: id }))
// The pointer and the keys back to the canvas; it stays live.
export const letGo = (id: string) => useLive.setState((s) => (s.inUse === id ? { inUse: null } : s))
export const goStill = (id: string) => useLive.setState((s) => (s.live.includes(id) ? { live: s.live.filter((x) => x !== id), inUse: s.inUse === id ? null : s.inUse } : s))
