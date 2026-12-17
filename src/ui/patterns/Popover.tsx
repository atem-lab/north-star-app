// What floats over the page (D-093; D-482's step 4: the one positioner): every menu (Menu's, the right-click's), a
// Select's list. Fixed to the viewport in a portal, so a scrolling panel or table can't clip it and a docked column
// can't cover it, in the menus' layer. From its anchor (below it unless it only fits above; `place.side` above or
// beside, `place.end` lined up with its right edge) or at a point (`place.point`, staying inside `place.within`).
// Placed once it has drawn (its own size decides where), it follows its anchor when something scrolls or the window
// resizes. A press outside it and its anchor closes it, the wheel too where asked (a right-click's); Escape closes only
// it and gives focus back. A menu comes cell by cell by holding an Appear itself (Menu, ContextMenu); a Select's list
// comes at once.
import { useRef, type HTMLAttributes, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { useFloating, type Place } from '../foundation/floating'
import { useDismiss } from '../foundation/useDismiss'
import styles from './Popover.module.css'

const NO_ANCHOR = { current: null }

type Props = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  anchor?: RefObject<HTMLElement | null>
  place?: Place
  // `refocus`: give focus back to the anchor.
  onClose: (refocus: boolean) => void
  children: ReactNode
  // As wide as the anchor at least, else this (a token's px).
  minWidth?: number
  wheel?: boolean
  // Controls of their own in it, not a menu (a piece's own tools beside its spine, D-500): on the menus' frame, in a row.
  framed?: boolean
  elRef?: RefObject<HTMLElement | null>
  [data: `data-${string}`]: unknown
}

export function Popover({ anchor = NO_ANCHOR, place, onClose, children, minWidth, wheel, framed, elRef, className, style, ...rest }: Props) {
  const own = useRef<HTMLDivElement>(null)
  const root = (elRef as RefObject<HTMLDivElement | null>) ?? own
  useDismiss(root, (why) => onClose(why === 'escape'), { escape: true, wheel, inside: [anchor] })
  const at = useFloating(anchor, root, true, { minWidth }, place)

  // First drawn unseen where it will live, measured, then placed.
  const host = at?.host ?? anchor.current?.closest('dialog') ?? document.body
  return createPortal(
    <div
      {...rest}
      ref={root}
      className={[styles.popover, className].filter(Boolean).join(' ')}
      style={{ ...style, ...at?.style }}
      data-placed={at ? true : undefined}
    >
      {framed ? <div className={styles.framed}>{children}</div> : children}
    </div>,
    host,
  )
}
