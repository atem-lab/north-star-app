// Resting the pointer on a thing that has a lesson (its `data-learn` anchor, a piece by its kind: teach.ts) shows the
// lesson chip beside it, on the side with the most room (restingSpot), below the breadcrumb's row (`--hud-h`) and clear
// of the spine and docked columns; only a lesson not seen yet (a seen one is in `?`). Not while something is busy (a
// drag, typing, a menu: busy.ts). Placed by the one door, Popover, at that point (kept on screen); leaving it, a press
// anywhere else or Escape takes it away.
import { useEffect, useRef, useState } from 'react'
import { Popover } from '../ui/patterns/Popover'
import { sheetEdges } from '../ui/foundation/sheet'
import { tokenPx } from '../styles/cssToken'
import { LessonChip, thumbW } from './LessonChip'
import { readBusy } from './busy'
import { restingSpot } from './restingSpot'
import { lessonFor, useHoverChip, type NoteInfo } from './teach'

// How long the pointer rests before the chip comes, and how long it stays once the pointer has left the thing.
const REST_MS = 700
const AWAY_MS = 250

type Shown = { id: string; x: number; y: number }
export function Resting({ notes, onWatch }: { notes: NoteInfo[]; onWatch: (id: string) => void }) {
  const [shown, setShown] = useState<Shown | null>(null)
  const card = useRef<HTMLElement>(null)
  const notesRef = useRef(notes)
  notesRef.current = notes

  useEffect(() => {
    let el: Element | null = null
    let rest: ReturnType<typeof setTimeout> | undefined
    let away: ReturnType<typeof setTimeout> | undefined
    // Where the pointer is now (it moves on a thing between pointerover's).
    let at: [number, number] = [0, 0]
    const onMove = (e: PointerEvent) => {
      at = [e.clientX, e.clientY]
    }
    // Beside it where there's room: below the breadcrumb's row, clear of the spine and docked columns (the sheet's
    // edges), a margin from the window's (Popover still keeps it on screen).
    const place = (r: DOMRect): { x: number; y: number } => {
      const m = tokenPx('--space-2')
      const { x0, x1 } = sheetEdges()
      const area = { left: x0 + m, top: tokenPx('--hud-h'), right: innerWidth - x1 - m, bottom: innerHeight - m }
      const chip = { w: Math.min(tokenPx('--size-md'), innerWidth - 2 * tokenPx('--space-4')), h: (thumbW() * 10) / 16 + 2 * tokenPx('--space-1') }
      return restingSpot(r, at, chip, area, m)
    }
    const onOver = (e: PointerEvent) => {
      at = [e.clientX, e.clientY]
      const t = e.target as Element | null
      if (!t?.closest) return
      if (card.current?.contains(t)) return clearTimeout(away)
      const host = t.closest('[data-learn]')
      const id = host && !host.closest('[data-coach]') ? lessonFor(host) : null
      // Only a lesson not seen yet.
      const note = id ? notesRef.current.find((n) => n.id === id && !n.seen) : null
      if (host && host === el) return clearTimeout(away)
      clearTimeout(rest)
      el = note ? host : null
      if (!note || !host) {
        away = setTimeout(() => setShown(null), AWAY_MS)
        return
      }
      rest = setTimeout(() => {
        if (Object.values(readBusy()).some(Boolean)) return
        setShown({ id: note.id, ...place(host.getBoundingClientRect()) })
      }, REST_MS)
    }
    addEventListener('pointerover', onOver, { passive: true })
    addEventListener('pointermove', onMove, { passive: true })
    return () => {
      removeEventListener('pointerover', onOver)
      removeEventListener('pointermove', onMove)
      clearTimeout(rest)
      clearTimeout(away)
    }
  }, [])

  const note = shown ? notes.find((n) => n.id === shown.id) : null
  const on = !!(note && shown)
  useEffect(() => {
    useHoverChip.setState({ on })
    return () => useHoverChip.setState({ on: false })
  }, [on])
  if (!note || !shown) return null
  return (
    <Popover place={{ point: [shown.x, shown.y] }} onClose={() => setShown(null)} elRef={card} data-coach>
      <LessonChip
        chip={{ seen: note.seen, area: note.area, title: note.title, pages: note.pages, scene: note.scene }}
        onPointerLeave={() => setShown(null)}
        onWatch={() => {
          setShown(null)
          onWatch(note.id)
        }}
      />
    </Popover>
  )
}
