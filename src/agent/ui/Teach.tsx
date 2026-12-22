// A way of working, taught to the agent in your own words (D-535): kept as a line of its notes (recipes.ts).
import { useState } from 'react'
import { RECIPE_NAME_MAX, RECIPE_STEPS_MAX } from '../../model/limits'
import { Button } from '../../ui/primitives/Button'
import { Field } from '../../ui/primitives/Field'
import { withRecipe } from '../recipes'
import { agentActions, useAgent } from './agentStore'
import styles from './AgentPanel.module.css'

export function Teach({ onDone, steps: from = '' }: { onDone: () => void; steps?: string }) {
  const [name, setName] = useState('')
  const [steps, setSteps] = useState(from)
  const ready = !!name.trim() && !!steps.trim()
  const save = () => {
    if (!ready) return
    void agentActions.saveNotes(withRecipe(useAgent.getState().notes, { name, steps }))
    onDone()
  }
  return (
    <div className={styles.teaching}>
      <Field value={name} onChange={setName} label="Its name" placeholder="Its name: Weekly check" maxLength={RECIPE_NAME_MAX} autoFocus onEscape={onDone} />
      <Field multiline rows={3} value={steps} onChange={setSteps} label="What it does" placeholder="What to do, in your words: list what changed since Monday, then what is late" maxLength={RECIPE_STEPS_MAX} onEscape={onDone} />
      <div className={styles.answers}>
        <Button tone="primary" disabled={!ready} onClick={save}>
          Keep it
        </Button>
        <Button onClick={onDone}>Not now</Button>
      </div>
    </div>
  )
}
