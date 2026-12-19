// The sites live on this canvas (D-518, docs/specs/media.md §8c), by their pieces: drawn instead of their cards, at most
// LIVE_MAX (the oldest goes still), and the one in use, which has the pointer and the keys. This tab's alone: never
// written, never shown to others.
import { create } from 'zustand'

const LIVE_MAX = 3

export const useLive = create<{ live: string[]; inUse: string | null }>(() => ({ live: [], inUse: null }))

// Under this many px wide on the screen it's too small to use where it is.
const USE_MIN = 320

export const putInUse = (id: string) => useLive.setState((s) => ({ live: [...s.live.filter((x) => x !== id), id].slice(-LIVE_MAX), inUse: id }))
// Used where it stands, or in its focus when it's too small there.
export const openLive = (id: string, shownW: number, focus: () => void) => (shownW < USE_MIN ? focus() : putInUse(id))
// The pointer and the keys back to the canvas; it stays live.
export const letGo = (id: string) => useLive.setState((s) => (s.inUse === id ? { inUse: null } : s))
export const goStill = (id: string) => useLive.setState((s) => (s.live.includes(id) ? { live: s.live.filter((x) => x !== id), inUse: s.inUse === id ? null : s.inUse } : s))
