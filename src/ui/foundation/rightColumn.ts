// The right side is one column holding the things you opened (D-516): a card's or a task's panel (SidePanel), a document
// read beside the agent (DocReader). With more than one there are tabs over the panel's head (RightTabs), the last
// opened in front, three at most. A thing is there while its panel is up, and after it too when it can be opened again
// (`open`): a card picked after another leaves the first as a tab. Its `×` closes the one in front and the one before
// comes forward; Escape, or letting go of it on the canvas, closes them all.
import { useLayoutEffect } from 'react'
import { create } from 'zustand'

export type Opened = { id: string; kind: string; name: string; open?: () => void }
type State = { things: Opened[]; front: string | null }
export const useRightColumn = create<State>(() => ({ things: [], front: null }))

const TABS_MAX = 3
// The panels up now, and the wait before what was opened is let go of once none is: one thing leading to another (a
// card to a task in its deck) leaves the column empty while the view travels.
const up = new Set<string>()
const KEEP_MS = 1500
let letGo: ReturnType<typeof setTimeout> | undefined
const set = (things: Opened[], front: string | null) => useRightColumn.setState({ things, front })

export function bringFront(id: string) {
  const { things } = useRightColumn.getState()
  const t = things.find((x) => x.id === id)
  if (!t) return
  useRightColumn.setState({ front: id })
  if (!up.has(id)) t.open?.()
}

// Everything let go of: no tab stays behind, the one being closed (`closing`, still up as it leaves) neither.
export function clearOpened(closing?: string) {
  const { things } = useRightColumn.getState()
  set(
    things.filter((t) => t.id !== closing && up.has(t.id)),
    null,
  )
}

// What a tab would open again is gone (a card or a task deleted): its tab goes. `there` says what still is.
export function dropGone(there: (id: string) => boolean) {
  const { things, front } = useRightColumn.getState()
  const left = things.filter((t) => !t.open || there(t.id))
  if (left.length !== things.length) set(left, left.some((t) => t.id === front) ? front : null)
}

// The one in front closed by its own `×`: the one opened before it comes forward. Called after `close`, so a thing that
// shares its place (two cards have one selection) is opened over it.
export function closeOpened(id: string, close: () => void) {
  const { things } = useRightColumn.getState()
  const at = things.findIndex((t) => t.id === id)
  const rest = things.filter((t) => t.id !== id)
  close()
  const next = rest[Math.min(Math.max(at - 1, 0), rest.length - 1)]
  set(rest, next?.id ?? null)
  if (next) bringFront(next.id)
}

// A panel is up, `on` false once it starts leaving.
export function useOpened({ id, kind, name, open }: Opened, on: boolean) {
  const reopens = !!open
  useLayoutEffect(() => {
    if (!on) return
    clearTimeout(letGo)
    up.add(id)
    const { things } = useRightColumn.getState()
    const me: Opened = { id, kind, name, ...(open ? { open } : {}) }
    const there = things.some((t) => t.id === id)
    let next = there ? things.map((t) => (t.id === id ? me : t)) : [...things, me]
    // One too many: the oldest that isn't up goes.
    while (next.length > TABS_MAX) {
      const old = next.find((t) => t.id !== id && !up.has(t.id)) ?? next[0]
      next = next.filter((t) => t !== old)
    }
    set(next, id)
    return () => {
      up.delete(id)
      // What can't be opened again goes with its panel.
      if (!reopens) set(useRightColumn.getState().things.filter((t) => t.id !== id), useRightColumn.getState().front)
      if (!up.size) {
        clearTimeout(letGo)
        letGo = setTimeout(() => clearOpened(), KEEP_MS)
      }
    }
    // Its words changing (a title typed) is written below, without coming to the front again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, on, reopens])
  useLayoutEffect(() => {
    const { things } = useRightColumn.getState()
    if (!things.some((t) => t.id === id && (t.name !== name || t.kind !== kind))) return
    useRightColumn.setState({ things: things.map((t) => (t.id === id ? { ...t, name, kind } : t)) })
  }, [id, name, kind])
}

// Behind another one now: there, but not shown.
export const useBehind = (id: string) => useRightColumn((s) => s.things.length > 1 && s.front !== null && s.front !== id && up.has(s.front))
