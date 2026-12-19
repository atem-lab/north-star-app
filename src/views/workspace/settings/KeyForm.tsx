// Where an OpenAI key is pasted: a workspace's (WorkspaceKeySettings.tsx) and the lab's (the backoffice), apart from both
// so neither brings the other's page.
import { useState, type FormEvent } from 'react'
import { Button } from '../../../ui/primitives/Button'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { Field } from '../../../ui/primitives/Field'
import type { Ended } from '../../../ui/foundation/ended'
import styles from './KeyForm.module.css'

// The key's form: pasted, then saved (checked with OpenAI first); the backoffice's key too (D-434).
export function KeyForm({ busy, ended, onSave, onCancel, label = "the workspace's OpenAI key" }: { busy: boolean; ended?: Ended; onSave: (key: string) => void; onCancel?: () => void; label?: string }) {
  const [draft, setDraft] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (draft.trim()) onSave(draft.trim())
  }
  return (
    <form className={styles.keyForm} onSubmit={submit}>
      <Field className={styles.input} type="password" autoComplete="off" spellCheck={false} placeholder="sk-…" label={label} value={draft} onChange={setDraft} />
      <ButtonGroup>
        {onCancel && (
          <Button type="button" onClick={onCancel}>
            cancel
          </Button>
        )}
        <Button tone="main" type="submit" disabled={!draft.trim()} working={busy} ended={ended}>
          save
        </Button>
      </ButtonGroup>
    </form>
  )
}
