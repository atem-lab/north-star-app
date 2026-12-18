// A card's fields in its panel (D-516): a row for each that holds something, its word then its value typed or picked in
// place. One with nothing in it is a `+ word` in the panel's Add row; pressed, its row comes with the keyboard in it, and
// stays while the card is open (a value cleared by a wrong press is picked again where it was).
import { useState, type ReactNode } from 'react'
import { PanelAdd, PanelSection } from '../../../ui/patterns/SidePanel'
import styles from './CardPanel.module.css'

export type FieldRow = { key: string; word: string; add?: string; has: boolean; value: (fresh: boolean) => ReactNode }

export function FieldRows({ name, rows, editor }: { name: string; rows: FieldRow[]; editor: boolean }) {
  // The ones shown though empty: added here, or touched.
  const [kept, setKept] = useState<readonly string[]>([])
  const [fresh, setFresh] = useState<string | null>(null)
  const shown = rows.filter((r) => r.has || kept.includes(r.key))
  const keep = (key: string) => setKept((k) => (k.includes(key) ? k : [...k, key]))
  return (
    <>
      <PanelSection name={name} empty={!shown.length}>
        <div className={styles.plan}>
          {shown.map((r) => (
            <div key={r.key} className={styles.fieldRow} onFocus={() => keep(r.key)}>
              <span className={styles.word}>{r.word}</span>
              <div className={styles.value}>{r.value(fresh === r.key)}</div>
            </div>
          ))}
        </div>
      </PanelSection>
      {editor &&
        rows
          .filter((r) => !shown.includes(r))
          .map((r) => (
            <PanelAdd
              key={r.key}
              label={r.add ?? r.word}
              onClick={() => {
                keep(r.key)
                setFresh(r.key)
              }}
            />
          ))}
    </>
  )
}
