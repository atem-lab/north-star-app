// A field's text kept apart from what's stored until it's committed (Enter or leaving it, D-221): a change from
// elsewhere shows unless it's being typed in; leaving (the panel closing) with something typed keeps it. CommitField's
// (D-359; was in CardPanel.tsx). A `save` that gives back its write (a promise) is watched: once it's over, the field
// shows what is stored, so a value refused (not a number, the rules) never stays as if it were kept.
import { useEffect, useRef, useState } from 'react'

export function useCommit(value: string, save: (v: string) => unknown) {
  const [draft, setDraft] = useState(value)
  const dirty = useRef(false)
  const latest = useRef({ draft, save, value })
  latest.current = { draft, save, value }
  useEffect(() => {
    if (!dirty.current) setDraft(value)
  }, [value])
  useEffect(
    () => () => {
      const { draft: d, save: s, value: v } = latest.current
      if (dirty.current && d !== v) s(d)
    },
    [],
  )
  return {
    draft,
    setDraft: (v: string) => ((dirty.current = true), setDraft(v)),
    commit: () => {
      const done = dirty.current && draft !== value ? save(draft) : undefined
      dirty.current = false
      const stored = () => void (!dirty.current && setDraft(latest.current.value))
      if (done instanceof Promise) done.then(stored, stored)
    },
    revert: () => ((dirty.current = false), setDraft(value)),
  }
}
