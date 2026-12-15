// A lesson due here (the coach's queue: its trigger, its calm, nothing busy) waits as the lesson chip at the top right,
// that lesson's title; nothing opens by itself. Several: `1/2 ‹ ›`. `×` folds one away for now, nothing marked seen.
import { useEffect, useState } from 'react'
import { LessonChip, type ChipData } from './LessonChip'
import { useHoverChip } from './teach'
import styles from './LessonChip.module.css'

export type WaitingItem = { key: string; chip: ChipData }

export function Waiting({ items, onWatch }: { items: WaitingItem[]; onWatch: (key: string) => void }) {
  const [at, setAt] = useState(0)
  const [away, setAway] = useState<string[]>([])
  const hover = useHoverChip((h) => h.on)
  const left = items.filter((i) => !away.includes(i.key))
  const count = left.length
  useEffect(() => {
    if (at > count - 1) setAt(Math.max(0, count - 1))
  }, [at, count])
  const here = Math.min(at, count - 1)
  const item = left[here]
  if (!item) return null
  return (
    <div className={styles.corner}>
      <LessonChip
        key={item.key}
        chip={item.chip}
        still={hover}
        onWatch={() => onWatch(item.key)}
        onLater={() => setAway((a) => [...a, item.key])}
        pager={{ at: here, count, onPrev: () => setAt((a) => (a - 1 + count) % count), onNext: () => setAt((a) => (a + 1) % count) }}
      />
    </div>
  )
}
