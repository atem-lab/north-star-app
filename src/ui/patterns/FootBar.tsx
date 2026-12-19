// The bar at the foot for something going on while the app is used (D-519): what plays, what is being recorded. Where
// the toast shows, which stands over it while both are there; one at a time. `note` is a line over its row. Its name is
// read out (`label`); it never takes the focus by itself.
import type { ReactNode } from 'react'
import styles from './FootBar.module.css'

export function FootBar({ label, note, children }: { label: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className={styles.bar} aria-label={label} data-foot-bar data-sheet>
      {note && <p className={styles.note}>{note}</p>}
      <div className={styles.row}>{children}</div>
    </section>
  )
}
