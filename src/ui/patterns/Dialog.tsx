// A small window that asks one thing (D-359): the one Window with its head (D-482: the title on paper), what it asks,
// its answers at the foot on the right, the go last (`primary`). Window has the anatomy itself now; Dialog is kept for
// its caller (the workspaces page's naming window) until that moves to `<Window title foot>` (docs/specs/overlays.md §2).
import type { ReactNode } from 'react'
import { Window } from './Window'
import styles from './Dialog.module.css'

type Props = {
  title: string
  // The small line over the title: what it's about (`Workspaces`, the thing renamed).
  context?: string
  onClose: () => void
  // Its answers (Buttons), joined at the foot.
  foot: ReactNode
  children?: ReactNode
}

export function Dialog({ title, context, onClose, foot, children }: Props) {
  return (
    <Window title={title} context={context} onClose={onClose} foot={foot} className={styles.dialog}>
      {children}
    </Window>
  )
}
