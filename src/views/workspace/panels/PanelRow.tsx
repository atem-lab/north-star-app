// One row of a panel's list of other things (D-361, D-516): what it is to this one in a word (`solves`; left out on the
// rows after the first of a kind), a square in its colour, its name as a link that goes there, a quiet word after it, and
// `×` on hover while editing. `depth`: steps in, for a row under another.
import type { ReactNode } from 'react'
import { Button } from '../../../ui/primitives/Button'
import styles from './CardPanel.module.css'
import { CloseIcon } from '../../../ui/icons/icons'

type Props = {
  // What it is to this one; undefined: the list has no such words.
  kind?: ReactNode
  // The square's colour: the card's it goes to.
  tone?: string
  depth?: number
  faint?: boolean
  name: ReactNode
  onGo: () => void
  goTitle?: string
  type?: ReactNode
  onRemove?: () => void
  removeTitle?: string
}

export function PanelRow({ kind, tone, depth = 0, faint, name, onGo, goTitle, type, onRemove, removeTitle = 'Remove' }: Props) {
  return (
    <div className={styles.link} data-kind={kind !== undefined || undefined} data-faint={faint || undefined} data-card={tone ? true : undefined} style={{ ['--row-card' as string]: tone, ...(depth ? { paddingLeft: `calc(${depth} * var(--space-4))` } : undefined) }}>
      {kind !== undefined && <span className={styles.word}>{kind}</span>}
      {tone && <span className={styles.swatch} aria-hidden />}
      <Button link className={styles.to} onClick={onGo} title={goTitle}>
        {name}
      </Button>
      {type !== undefined && type !== '' && <span className={styles.type} title={typeof type === 'string' ? type : undefined}>{type}</span>}
      {onRemove && (
        <Button icon tone="danger" className={styles.x} title={removeTitle} onClick={onRemove}>
          <CloseIcon />
        </Button>
      )}
    </div>
  )
}
