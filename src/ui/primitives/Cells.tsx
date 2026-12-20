// A column of tools as cells (D-503, a piece's spine): stacked with no gap, every glyph alone in it (a Button, a Menu's
// trigger) a cell as wide as the column, no fill, its glyph dim, the strongest ink when pointed
// at (Button's `data-cell`, D-513). The one pointed at or with the keyboard says its word on a tag beside the column,
// level with it, on a menu's frame (`say`, on by default; never while its menu is open). The tag is only seen: the
// button keeps its name. Apart from ButtonGroup, so what only a workspace uses stays out of the first load.
import type { HTMLAttributes, ReactNode } from 'react'
import { InCells } from './rows'
import { useSay } from './useSay'
import styles from './Cells.module.css'

type Props = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  children: ReactNode
  // Read out for the column (a toolbar's name).
  label?: string
  // A tool's word on a tag beside the column while it's pointed at or focused.
  say?: boolean
}

export function Cells({ children, label, say = true, className, ...rest }: Props) {
  const { box, tag } = useSay<HTMLSpanElement>(say)
  return (
    <span {...rest} {...box} role="group" aria-label={label} className={[styles.cells, className].filter(Boolean).join(' ')}>
      <InCells.Provider value>{children}</InCells.Provider>
      {tag}
    </span>
  )
}
