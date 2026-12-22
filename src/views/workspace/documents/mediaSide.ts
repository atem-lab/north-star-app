// A media piece opened beside the canvas (D-534, docs/specs/island.md §2): the right column holds it, the canvas stays
// level beside it. One at a time; its share of the window (25 to 75 %, half to start) dragged at its edge and kept in
// this browser. Its focus (`?focus=`) is the whole window, as before.
import { create } from 'zustand'
import { KEY, keepLocal, readLocal } from '../../../state/local'

export const SIDE_SHARE = { min: 0.25, max: 0.75, start: 0.5 }
const kept = Number(readLocal(KEY.mediaSide))
const clamp = (x: number) => Math.min(SIDE_SHARE.max, Math.max(SIDE_SHARE.min, x))

export const useMediaSide = create<{ id: string | null; share: number }>(() => ({
  id: null,
  share: kept ? clamp(kept) : SIDE_SHARE.start,
}))

export const openSide = (id: string) => useMediaSide.setState({ id })
export const closeSide = () => useMediaSide.setState({ id: null })
export const dragSide = (share: number) => useMediaSide.setState({ share: clamp(share) })
export const keepSide = () => keepLocal(KEY.mediaSide, String(Math.round(useMediaSide.getState().share * 100) / 100))
