// Drawing a section (D-130, D-188): the side nav's `+` → section turns the space's pointer into a crosshair; press, drag,
// release draws the frame (snapped to the grid, alt = free) and its name is typed at once. Escape, or a press that
// doesn't drag, leaves it. A card that holds cards is drawn the same way (D-531, `holder` its type): the cards wholly
// inside the frame go in, over nothing it's an empty frame; it's selected, its panel open for its name.
import { useState, type PointerEvent as ReactPointerEvent } from 'react'
import { addLabel, SECTION_MIN } from '../../../data/labels'
import { snap } from '../../../data/grid'
import { useCanvasView } from './viewStore'
import { useEscapeLayer } from '../../../ui/foundation/useEscapeLayer'
import { addHolder } from '../../../data/cards'
import { HOLDER_PX } from '../../../model/world'
import { typeWord } from '../../../model/cardTypes'
import { onPlane, setSelection } from './selection'
import { useWs } from './context'
import { dragPointer } from '../../../ui/foundation/dragPointer'
import styles from './DrawSection.module.css'

type Props = { space: string; toSpace: (clientX: number, clientY: number) => [number, number]; holder?: string }

export function DrawSection({ space, toSpace, holder }: Props) {
  const { wid, cards } = useWs()
  // Escape stops it, before anything under it hears the key (the Escape stack, D-359).
  useEscapeLayer(() => useCanvasView.setState({ drawing: null, packing: null }))
  // The frame being drawn, on screen (px from this overlay's corner).
  const [rect, setRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null)

  const press = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    const box = el.getBoundingClientRect()
    const [sx, sy] = [e.clientX, e.clientY]
    const a = toSpace(sx, sy)
    let b: [number, number] | null = null
    // Held by the overlay, so the frame goes on over anything; a cancel (the system took the pointer) draws nothing.
    dragPointer(
      e,
      (ev) => {
        b = toSpace(ev.clientX, ev.clientY)
        setRect({ x: Math.min(sx, ev.clientX) - box.left, y: Math.min(sy, ev.clientY) - box.top, w: Math.abs(ev.clientX - sx), h: Math.abs(ev.clientY - sy) })
        if (ev.altKey) el.dataset.free = 'true'
        else delete el.dataset.free
      },
      async (ev) => {
        setRect(null)
        useCanvasView.setState({ drawing: null, packing: null })
        if (!b || ev.type === 'pointercancel') return
        const at = (v: number) => (ev.altKey ? Math.round(v) : snap(v))
        const x = at(Math.min(a[0], b[0]))
        const y = at(Math.min(a[1], b[1]))
        if (holder) {
          const w = Math.max(HOLDER_PX.minW, at(Math.max(a[0], b[0])) - x)
          const h = Math.max(HOLDER_PX.minH, at(Math.max(a[1], b[1])) - y)
          const inside = new Set(onPlane.hit({ l: x, t: y, r: x + w, b: y + h }, true))
          const id = addHolder(wid, space, holder, cards.filter((c) => inside.has(c.id)), [x, y], { w, h })
          if (id) setSelection([id])
          return
        }
        const w = Math.max(SECTION_MIN.w, at(Math.max(a[0], b[0])) - x)
        const h = Math.max(SECTION_MIN.h, at(Math.max(a[1], b[1])) - y)
        const id = await addLabel(wid, { pieceId: space, text: '', kind: 'section', x, y, w, h })
        useCanvasView.setState({ labelSelected: id, labelEditing: id, fresh: id })
      },
    )
  }

  return (
    <div className={styles.draw} onPointerDown={press} aria-label={holder ? `Draw a ${typeWord(holder).toLowerCase()}` : 'Draw a section'} data-holder={holder}>
      {rect && <div className={styles.rect} style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }} />}
      {!rect && (
        <span className={styles.hint} data-learn="crosshair">
          {holder ? `drag round the cards a ${typeWord(holder).toLowerCase()} holds` : 'drag to draw a section'}
        </span>
      )}
    </div>
  )
}
