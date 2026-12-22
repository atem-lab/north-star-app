// The selected cell's bar (D-212, D-508): under a matrix's or a table's selected cell, at screen size, kept on the
// screen: where it is (its row × its column), then what can be done to its value, the same parts in both. A matrix's
// adds `doesn't apply`, how sure and a note (Matrix.tsx); a table's own column gets its steps, `type`/`clear` or its
// tick. On the canvas (an unframed one, D-228) it's counter-scaled and not kept in: the canvas pans.
import { CloseIcon, EditIcon } from '../../../ui/icons/icons'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '../../../ui/primitives/Button'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { Console } from '../../../ui/patterns/Console'
import { TONE_VAR } from '../../../data/matrix'
import type { Step } from '../../../model/matrix'
import styles from './CellBar.module.css'

type Props = {
  row: string
  col: string
  // Under the cell, in the layer's screen px.
  at: [number, number]
  // The layer's width, to keep it in; 0 on the canvas.
  room: number
  onCanvas?: boolean
  children: ReactNode
  'data-learn'?: string
}

export function CellBar({ row, col, at, room, onCanvas, children, 'data-learn': learnAs = 'cell-bar' }: Props) {
  const bar = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = bar.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.offsetWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const left = room && w ? Math.max(8, Math.min(at[0], room - w - 8)) : at[0]
  return (
    <Console ref={bar} at="under" fill={false} className={styles.bar} data-on-canvas={onCanvas || undefined} data-learn={learnAs} data-screen-sized style={{ left, top: at[1] + 8 }} aria-label="Cell" onPointerDown={(e) => e.stopPropagation()}>
      <div className={styles.where}>
        <span>{row || 'untitled'}</span>
        <span className={styles.cross}>×</span>
        <span>{col || 'untitled'}</span>
      </div>
      {children}
    </Console>
  )
}

// A scale's steps, the one it's on pressed in its colour; pressed again, it's cleared. `face` draws a step's mark (a
// matrix's square or glyph, a table's glyph).
export function CellSteps({ steps, current, editor, face, toolClass, onPick }: { steps: Step[]; current?: string; editor: boolean; face: (s: Step) => ReactNode; toolClass?: string; onPick: (id: string | undefined) => void }) {
  return (
    <ButtonGroup className={styles.group} label="Steps">
      {steps.map((s) => (
        <Button
          key={s.id}
          className={toolClass}
          pressed={current === s.id}
          disabled={!editor}
          style={{ ['--tone' as string]: TONE_VAR[s.tone], ['--button-on' as string]: TONE_VAR[s.tone] }}
          title={s.label}
          onClick={() => onPick(current === s.id ? undefined : s.id)}
        >
          {face(s)} {s.label}
        </Button>
      ))}
    </ButtonGroup>
  )
}

// A number or a few words: `type` (or `change` once there's one) and `clear`.
export function CellTyped({ has, onType, onClear }: { has: boolean; onType: () => void; onClear: () => void }) {
  return (
    <ButtonGroup>
      <Button icon label={has ? 'change' : 'type'} onClick={onType} title="type it">
        <EditIcon />
      </Button>
      {has && (
        <Button icon label="clear" onClick={onClear} title="clear it">
          <CloseIcon />
        </Button>
      )}
    </ButtonGroup>
  )
}
