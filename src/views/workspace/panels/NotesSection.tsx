// A panel's notes (D-361: a card's and a task's had each written it): Inter, as long as they are; kept as typed and on
// leaving the field (Enter is a new line), Escape leaves it too. Nothing typed clears them (`onSave(undefined)`).
import { useRef, useState } from 'react'
import { CommitField } from '../../../ui/primitives/CommitField'
import { PanelSection } from '../../../ui/patterns/SidePanel'
import styles from './CardPanel.module.css'

type Props = { value?: string; placeholder: string; max: number; editor: boolean; onSave: (notes: string | undefined) => void }

export function NotesSection({ value, placeholder, max, editor, onSave }: Props) {
  // Opened from the Add row: the field with the keyboard in it, there until it's left with nothing written.
  const [open, setOpen] = useState(false)
  // What was written stays in sight while its write comes back.
  const wrote = useRef(false)
  return (
    <PanelSection name="notes" add={editor && !value && !open ? { label: 'note', onClick: () => setOpen(true) } : undefined} empty={!value && !open}>
      <CommitField
        enter="newline"
        escape="keep"
        className={styles.notes}
        rows={2}
        value={value ?? ''}
        readOnly={!editor}
        placeholder={placeholder}
        maxLength={max}
        label="Notes"
        autoFocus={open}
        onEnd={() => !wrote.current && setOpen(false)}
        onSave={(v) => {
          wrote.current = !!v.trim()
          onSave(v.trim() ? v : undefined)
        }}
      />
    </PanelSection>
  )
}
