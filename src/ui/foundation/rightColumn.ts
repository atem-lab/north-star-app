// The right side is one column holding the thing you opened (D-516, D-527): a card's or a task's panel (SidePanel), a
// document read beside the agent (DocReader). Only that one, no tabs (D-527, the user: only the card I opened): a thing
// opened after another lets the first go. Two can be up at once for a moment (a card to a task in its deck, a document
// beside the agent and a card): the last in front, the other behind it until the front one closes.
import { useLayoutEffect } from 'react'
import { create } from 'zustand'

export type Opened = { id: string; kind: string; name: string; open?: () => void }
type State = { things: Opened[]; front: string | null }
export const useRightColumn = create<State>(() => ({ things: [], front: null }))

// The panels up now, and the wait before what was opened is let go of once none is: one thing leading to another (a
// card to a task in its deck) leaves the column empty while the view travels.
const up = new Set<string>()
const KEEP_MS = 1500
let letGo: ReturnType<typeof setTimeout> | undefined
const set = (things: Opened[], front: string | null) => useRightColumn.setState({ things, front })

function bringFront(id: string) {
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
    // What was opened before and isn't up any more goes: nothing waits as a tab.
    const next = (there ? things.map((t) => (t.id === id ? me : t)) : [...things, me]).filter((t) => t.id === id || up.has(t.id))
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
