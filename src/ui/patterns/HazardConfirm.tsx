// "Are you sure?" for something that can't be taken lightly (D-182, D-183; its look D-482): the one Window with its
// head red (`tone="danger"`), the question as its title, a line or two under it, and the answers at the foot. No tape:
// the red says it. It comes cell by cell as every titled window (Appear) and leaves breaking apart cell by cell (D-034);
// reduced motion: neither. Focus inside on cancel first (or the gentler answer), Escape cancels, a press on the dark
// does nothing, `alertdialog` (onboarding reads it).
import { useRef } from 'react'
import { isReducedMotion } from '../../state/motion'
import { runCells } from '../primitives/Appear'
import { Button } from '../primitives/Button'
import styles from './HazardConfirm.module.css'
import { DUR } from '../foundation/motion'
import { stopCanvas } from '../foundation/canvasGuard'
import { Window } from './Window'

type Props = {
  title: string
  // The small line over the title: what it's about (the workspace, the canvas).
  context?: string
  // A line or two under the title.
  lines?: string[]
  confirm: string
  onConfirm: () => void
  onCancel: () => void
  // A second, gentler answer beside the dangerous one (D-313: `only from here` for a piece on other canvases too); when
  // given, it has the focus first instead of cancel.
  also?: { label: string; onSelect: () => void }
}

export function HazardConfirm({ title, context, lines = [], confirm, onConfirm, onCancel, also }: Props) {
  const box = useRef<HTMLElement>(null)
  const cancelBtn = useRef<HTMLButtonElement>(null)
  const alsoBtn = useRef<HTMLButtonElement>(null)
  const leaving = useRef(false)

  // Going away: the box breaks apart cell by cell, the dark goes with it, then the answer is given.
  const leave = (then: () => void) => {
    if (leaving.current) return
    leaving.current = true
    const el = box.current
    if (!el || isReducedMotion()) return then()
    el.parentElement?.setAttribute('data-leaving', 'true')
    runCells(el, 'exit', 0, DUR.exit, then)
  }

  return (
    <Window
      role="alertdialog"
      tone="danger"
      title={title}
      context={context}
      onClose={() => leave(onCancel)}
      scrimPress="keep"
      scrimProps={{ className: styles.scrim, ...stopCanvas }}
      focus={also ? alsoBtn : cancelBtn}
      elRef={box}
      className={styles.box}
      foot={
        <>
          {/* Cancel the strong one (focused), deleting the solid red one: here deleting is the point (D-344). */}
          <Button ref={cancelBtn} tone="main" onClick={() => leave(onCancel)}>
            cancel
          </Button>
          {also && (
            <Button ref={alsoBtn} onClick={() => leave(also.onSelect)}>
              {also.label}
            </Button>
          )}
          <Button tone="hazard" onClick={() => leave(onConfirm)}>
            {confirm}
          </Button>
        </>
      }
    >
      {lines.map((line, i) => (
        <p key={i} className={styles.line}>
          {line}
        </p>
      ))}
    </Window>
  )
}
