// The tag that says what a glyph in a column does (D-513, D-524): its word beside the column, level with it, on a menu's
// frame, while it's pointed at or has the keyboard; never for a finger, nor while its menu is open. The tag is only seen:
// the button keeps its name. What has one says its word in `data-say` (Button and Menu's trigger in `Cells` and `InSay`).
// Used by a piece's spine (`Cells`) and the workspace's (Spine.tsx): `box` goes on the column, `tag` in or beside it.
import { useRef, useState, type FocusEvent, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Label } from './Label'
import styles from './useSay.module.css'

// `float`: the class that places it when it is drawn in the page itself, over a docked column (the workspace's spine).
export function useSay<T extends HTMLElement>(on = true, float?: string) {
  const ref = useRef<T>(null)
  const [said, setSaid] = useState<{ word: string; top: number } | null>(null)
  // Which glyph it is: its word and where its middle is, in the column's own px (a scaled stage, the lessons' frame or
  // the canvas, counts its scale in the boxes).
  const find = (target: EventTarget) => {
    const b = (target as HTMLElement).closest<HTMLElement>('[data-say]')
    const r = ref.current?.getBoundingClientRect()
    if (!on || !b || !r || !ref.current?.contains(b) || b.getAttribute('aria-expanded') === 'true') return setSaid(null)
    const scale = r.height / (ref.current.offsetHeight || r.height)
    const br = b.getBoundingClientRect()
    setSaid({ word: b.dataset.say ?? '', top: (br.top + br.height / 2 - r.top) / scale })
  }
  const off = () => setSaid(null)
  const box = {
    ref,
    onPointerOver: (e: PointerEvent) => (e.pointerType === 'touch' ? off() : find(e.target)),
    onPointerLeave: off,
    onFocus: (e: FocusEvent) => find(e.target),
    onBlur: off,
    onClick: off,
  }
  const tag: ReactNode = on && said && (
    <span className={[styles.say, float].filter(Boolean).join(' ')} style={{ top: said.top }} data-said aria-hidden>
      <Label face="control">{said.word}</Label>
    </span>
  )
  return { box, tag: tag && float ? createPortal(tag, document.body) : tag }
}
