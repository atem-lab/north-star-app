// A document or a folder held and dragged into another folder, on Docs' page (D-459, docs/specs/shell.md): its row in the
// list, its sheet or its line in the tree is held; a folder in the tree, in the list or in the path takes it. What takes
// it says so with `data-into` (its id, '' the top). A finger scrolls, so it never drags: it has `move to` at the
// row's end (DocsPlace's MoveTo), as the keyboard has.
import type { PointerEvent as ReactPointerEvent } from 'react'
import { create } from 'zustand'
import type { WithId } from '../../../data/hooks'
import { moveDocument, moveFolder, type Folder } from '../../../data/folders'
import { escapeDrops, pressDrag, swallowClick } from '../../../ui/foundation/dragPointer'
import { DRAG_PX } from '../../../ui/foundation/feel'

// The way down to a folder, itself last.
export const folderPath = (id: string | null, folders: WithId<Folder>[]) => {
  const out: WithId<Folder>[] = []
  for (let f = folders.find((x) => x.id === id), n = 0; f && n < folders.length; f = folders.find((x) => x.id === f!.parent), n++) out.unshift(f)
  return out
}

// `from`: the folder it's in (null: the top).
export type Carried = { id: string; name: string; from: string | null; folder?: boolean }
// Where it may go: anywhere but where it is, and a folder never into itself or what's in it.
export const mayGoInto = (c: Carried, into: string | null, folders: WithId<Folder>[]) => into !== c.from && !(c.folder && folderPath(into, folders).some((f) => f.id === c.id))

// Moved there. Refused, the foot says why (history.ts) and it's where it was.
export const moveInto = (wid: string, c: Carried, into: string | null) => (c.folder ? moveFolder : moveDocument)(wid, c.id, into).catch(() => {})

// What's held, where the pointer is, and the folder under it that takes it (undefined: none).
export const useCarried = create<{ held: (Carried & { x: number; y: number }) | null; into: string | null | undefined }>(() => ({ held: null, into: undefined }))

export function carry(e: ReactPointerEvent, wid: string, c: Carried, folders: WithId<Folder>[]) {
  if (e.button !== 0 || e.pointerType === 'touch') return
  const [sx, sy] = [e.clientX, e.clientY]
  let free: (() => void) | undefined
  let dropped = false
  const end = () => useCarried.setState({ held: null, into: undefined })
  pressDrag(
    ({ clientX: x, clientY: y }) => {
      if (dropped || (!free && Math.hypot(x - sx, y - sy) < DRAG_PX)) return
      free ??= escapeDrops(() => ((dropped = true), end()))
      const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-into]')
      const into = el ? el.dataset.into || null : undefined
      useCarried.setState({ held: { ...c, x, y }, into: into !== undefined && mayGoInto(c, into, folders) ? into : undefined })
    },
    (ev) => {
      if (!free) return
      free()
      swallowClick()
      const { into } = useCarried.getState()
      end()
      if (into !== undefined && ev.type === 'pointerup') moveInto(wid, c, into)
    },
  )
}
