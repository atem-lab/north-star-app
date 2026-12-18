// The tabs of the right side's one column (D-516, foundation/rightColumn.ts), over the panel's own head: the things you
// opened, by name. Nothing while there is only one.
import { bringFront, useRightColumn } from '../foundation/rightColumn'
import { Tabs } from '../primitives/Tabs'
import { cut } from '../../model/words'
import styles from './RightTabs.module.css'

// Three of them fit the narrowest panel; the whole name is under them, in the head of the one in front.
const NAME_MAX = 14

export function RightTabs() {
  const { things, front } = useRightColumn()
  if (things.length < 2) return null
  return (
    <div className={styles.row}>
      <Tabs
        look="segments"
        label="What you opened"
        value={front ?? undefined}
        onChange={bringFront}
        options={things.map((t) => ({ value: t.id, label: cut(t.name.trim() || t.kind, NAME_MAX), title: `${t.kind}: ${t.name}` }))}
      />
    </div>
  )
}
