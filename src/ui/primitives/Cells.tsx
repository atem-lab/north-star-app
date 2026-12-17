// A column of tools as cells (D-503, a piece's spine): stacked with no gap, every glyph alone in it (a Button, a Menu's
// trigger) a cell as wide as the column, a block of its ink when pointed at (Button's `data-cell`, `--cell-ink`). The
// one pointed at or with the keyboard says its word on a tag beside the column, level with it (`say`, on by default;
// never while its menu is open). The tag is only seen: the button keeps its name. Its colours: `--cell-say` (the tag)
// and `--cell-say-ink` (its words). Apart from ButtonGroup, so what only a workspace uses stays out of the first load.
import { useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { InCells } from './rows'
import { Label } from './Label'
import styles from './Cells.module.css'

type Props = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  children: ReactNode
  // Read out for the column (a toolbar's name).
  label?: string
  // A tool's word on a tag beside the column while it's pointed at or focused.
  say?: boolean
}

export function Cells({ children, label, say = true, className, ...rest }: Props) {
  const root = useRef<HTMLSpanElement>(null)
  const [tag, setTag] = useState<{ word: string; top: number } | null>(null)
  // Which cell is pointed at or has the keyboard: its word and where its middle is, in the column's own px (a scaled
  // stage, the lessons' frame or the canvas, counts its scale in the boxes).
  const find = (e: { target: EventTarget }) => {
    if (!say) return
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-say]')
    const r = root.current?.getBoundingClientRect()
    if (!b || !r || !root.current?.contains(b) || b.getAttribute('aria-expanded') === 'true') return setTag(null)
    const scale = r.height / (root.current.offsetHeight || r.height)
    const br = b.getBoundingClientRect()
    setTag({ word: b.dataset.say ?? '', top: (br.top + br.height / 2 - r.top) / scale })
  }
  const off = () => setTag(null)
  return (
    <span
      {...rest}
      ref={root}
      role="group"
      aria-label={label}
      className={[styles.cells, className].filter(Boolean).join(' ')}
      onPointerOver={find}
      onPointerLeave={off}
      onFocus={find}
      onBlur={off}
      onClick={off}
    >
      <InCells.Provider value>{children}</InCells.Provider>
      {say && tag && (
        <span className={styles.say} style={{ top: tag.top }} aria-hidden>
          <Label face="control">{tag.word}</Label>
        </span>
      )}
    </span>
  )
}
