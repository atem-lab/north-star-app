// The loading curtain stays up while any part of the app "holds" it (auth, fonts, a page's code and data).
import { useLayoutEffect } from 'react'
import { create } from 'zustand'
import { loadBegan, loadMark } from './loads'
import type { Waits } from './part'

type CurtainState = {
  // key → human-readable status line, e.g. { workspaces: 'loading workspaces' }
  holds: Record<string, string>
  // False while the curtain covers the page. Entrances and text decode start the moment it turns
  // true, all together, as the page rebuilds.
  revealed: boolean
  hold: (key: string, label: string) => void
  release: (key: string) => void
  setRevealed: (revealed: boolean) => void
}

// Each key's holders, and its measure (state/loads.ts): from when it was first held to when the last let go. A page's
// code and its data hold under the page's one key, so one letting go never drops the other's hold.
const held = new Map<string, { n: number; done: () => void }>()

export const useCurtain = create<CurtainState>((set) => ({
  holds: {},
  revealed: false,
  hold: (key, label) => {
    const h = held.get(key)
    if (h) return void h.n++
    held.set(key, { n: 1, done: loadBegan('hold', key) })
    set((s) => ({ holds: { ...s.holds, [key]: label } }))
  },
  release: (key) => {
    const h = held.get(key)
    if (h && --h.n > 0) return
    h?.done()
    held.delete(key)
    set((s) => {
      const holds = { ...s.holds }
      delete holds[key]
      return { holds }
    })
  },
  setRevealed: (revealed) => {
    if (revealed) loadMark('revealed')
    set({ revealed })
  },
}))

// The app shell's own holds; a page's words are its part's (`useHoldPage`).
const LABELS: Record<string, string> = {
  auth: 'checking your session',
  fonts: 'loading type',
}

// Layout effect: registers before paint, so a page never flashes before the curtain knows about it.
// `says`: the hold's own line, for one with none in LABELS.
export function useHoldCurtain(key: string, holding: boolean, says?: string) {
  useLayoutEffect(() => {
    if (!holding) return
    const { hold, release } = useCurtain.getState()
    hold(key, says ?? LABELS[key] ?? key)
    return () => release(key)
  }, [key, holding, says])
}

// A page holding the curtain while its code or its data comes: one key and one line, both its part's (app.parts.ts).
export function useHoldPage(page: { name: string; shows: { waits: Waits } }, holding: boolean) {
  const w = page.shows.waits
  useHoldCurtain(w.as === 'curtain' ? w.key : page.name, holding, w.as === 'curtain' ? w.says : undefined)
}

export function useRevealed() {
  return useCurtain((s) => s.revealed)
}

// Dev-only handle for inspecting state from the console or automation.
if (import.meta.env.DEV && typeof window !== 'undefined') {
  ;(window as unknown as { __curtain: typeof useCurtain }).__curtain = useCurtain
}
