// A column docked to an edge of the screen (D-359): the shell every side panel is built on (the right panel, D-219; a
// document beside the agent; Talk, Tasks and Docs). What each had to do for itself before, once:
// - fixed to the edge (`side`), the screen's full height, `offset` from that edge (what's already there: a pane beside), `width` (the right panel's 400 by default);
// - on the ground under the main screen (D-387, foundation/sheet.ts): the screen draws back from
//   it, its shadow on it (D-516); the column itself is bare, the ground's colour, no line, no marks; only what the sheet has drawn back off is
//   shown, so the sheet's edge uncovers it as it opens and covers it again as it closes;
// - no entrance of its own (D-395): it's there at once, under the sheet, and the sheet drawing back is what shows it;
//   closing, it stays until the sheet is back over it (wrap it in <AnimatePresence>);
// - the canvas never hears a press, a wheel, a double-click or a right-click through it (stopCanvas);
// - Escape closes it (`onClose`), on the one Escape stack (useEscapeLayer): a menu or a thread opened over it first;
// - `role="dialog"` with its name: the canvas's keys and wheel step aside for what's over it (CanvasView's
//   SCROLLS_ITSELF, PlaneCards' keys).
// What's inside (a head, sections, a foot) is the caller's: SidePanel is the right panel's.
import { useEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { stopCanvas } from '../foundation/canvasGuard'
import { useEscapeLayer } from '../foundation/useEscapeLayer'
import { usePresence } from 'motion/react'
import { DUR } from '../foundation/motionTokens'
import { isReducedMotion } from '../../state/motion'
import { useSheetColumn } from '../foundation/sheet'
import { Light } from '../primitives/Light'
import styles from './EdgeColumn.module.css'

type Props = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  side?: 'right' | 'left'
  // From that edge (a CSS length: `calc(…)`, `12px`), and its width (the right panel's `--panel-w` without it).
  offset?: string
  width?: string | number
  // Read out.
  label: string
  // Escape and whatever closes it; `escape` false: the caller hears Escape itself.
  onClose?: () => void
  escape?: boolean
  // Into the body (default), or where it's drawn.
  portal?: boolean
  elRef?: RefObject<HTMLElement | null>
  // Behind another column in the same place (the right side's tabs, D-435): there, not shown, no press, no keys.
  behind?: boolean
  // What it holds is on its way, or it is doing something long (the agent): the light of work round it (D-453).
  working?: boolean
  // Closes (`onClose`) when a column opened on the other side would leave less canvas between them than a panel is wide.
  givesWay?: boolean
  // Level with the canvas: no shadow cast on it (D-534, a media piece beside the canvas).
  level?: boolean
  children: ReactNode
  'data-learn'?: string
}

export function EdgeColumn({ side = 'right', offset = '0px', width, label, onClose, givesWay, level, escape = true, portal = true, elRef, behind, working, className, style, children, ...rest }: Props) {
  const own = useRef<HTMLElement>(null)
  const root = elRef ?? own
  const [present, safeToRemove] = usePresence()
  // Leaving, it hears Escape no more: the next one is for what's under it (a plane's focus).
  useEscapeLayer(() => onClose?.(), { on: escape && !!onClose && !behind && present, root })
  // One behind another takes no room of its own: the one in front says how wide the column is.
  useSheetColumn(root, side, present && !behind, givesWay ? onClose : undefined, level)
  // Leaving: the sheet travels back over it first (Sheet.module.css's time), then it goes. The clock starts once, when it
  // starts leaving: `safeToRemove` is a new function on every draw of what holds it, and a holder that draws more often
  // than that time (a card's panel while the view glides home) kept it from ever going (tests/unit/edgeColumnLeaves).
  const remove = useRef(safeToRemove)
  remove.current = safeToRemove
  useEffect(() => {
    if (present) return
    const t = setTimeout(() => remove.current?.(), isReducedMotion() ? 0 : DUR.slow)
    return () => clearTimeout(t)
  }, [present])
  const column = (
    <aside
      ref={root}
      {...stopCanvas}
      {...rest}
      role="dialog"
      aria-label={label}
      data-side={side}
      data-sheet
      data-ground
      data-leaving={present ? undefined : ''}
      data-behind={behind || undefined}
      inert={behind || undefined}
      className={[styles.column, className].filter(Boolean).join(' ')}
      style={{ [side]: offset, '--column-off': offset, ...(width !== undefined ? { '--column-w': typeof width === 'number' ? `${width}px` : width } : {}), ...style } as CSSProperties}
    >
      {children}
      <Light state={working ? 'work' : 'off'} wide />
    </aside>
  )
  return portal ? createPortal(column, document.body) : column
}
