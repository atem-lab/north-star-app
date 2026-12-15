// The guide's state, apart from the book (Guide.tsx, a part fetched when `?` first opens it): who this person is here,
// whether the guide is open, and the side nav's dot.
import { useMemo } from 'react'
import { create } from 'zustand'
import { showDot } from './guideModel'
import type { Role } from './lessons'
import { useProgress } from './progress'

// This person's role in the open workspace, as the coach knows it (null: none known, every note counts).
export const useGuideRole = create<{ role: Role | null }>(() => ({ role: null }))
// Whether the guide is open, set by the coach: the side nav's `?` is pressed while it is, as every HUD tool is (D-343).
export const useGuideShown = create<{ open: boolean }>(() => ({ open: false }))

// The dot on the side nav's `?` (O6): something armed is still unseen, and `?` lists it here (as `new`).
export function useGuideDot(): boolean {
  const seen = useProgress((s) => s.seen)
  const armed = useProgress((s) => s.armed)
  const role = useGuideRole((s) => s.role)
  return useMemo(() => showDot({ seen, armed }, role), [seen, armed, role])
}

