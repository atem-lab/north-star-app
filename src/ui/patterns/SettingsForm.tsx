// Settings' form parts (D-491, after D-404), for every settings page (the app's, a workspace's, the agent's) and the
// backoffice: a group under a plain caps head, a setting as an aligned row (its name and words left, the control right,
// a field filling that column, every button at the row's right edge), a note. Apart from Settings' window, so a page
// drawn elsewhere (a workspace's pages, the backoffice) doesn't bring the window's code with it.
import type { ReactNode } from 'react'
import styles from './SettingsForm.module.css'

// A group of rows (D-491, after D-404): its name in caps over a line (`MEMBERS … 4`, no number), lines between its
// rows, an optional note under them. A page with one group gives no label: the page's title already names it.
export function Section({ label, count, note, children }: { label?: string; count?: number; note?: ReactNode; children?: ReactNode }) {
  return (
    <section className={styles.section}>
      {label && (
        <h4 className={styles.sectionHead}>
          <span>{label}</span>
          {count !== undefined && <span className={styles.sectionCount}>{count}</span>}
        </h4>
      )}
      {children && <div className={styles.body}>{children}</div>}
      {note && <div className={styles.foot}>{note}</div>}
    </section>
  )
}

// A setting (D-491): its name and what it does in the left column, the control in the right one, every row's starting
// at the same line; a field or a text fills that column, buttons stand at the row's right edge, never mid-row. `wide`
// is kept for callers whose control is long (a field, a text): it lays out the same.
export function Row({ label, hint, wide, children }: { label: ReactNode; hint?: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <div className={styles.row} data-wide={wide || undefined}>
      <div className={styles.rowText}>
        <span className={styles.rowLabel}>{label}</span>
        {hint && <span className={styles.hint}>{hint}</span>}
      </div>
      <div className={styles.rowValue}>{children}</div>
    </div>
  )
}

// Readable help text inside a section (not faint).
export function Note({ children, tone }: { children: ReactNode; tone?: 'error' }) {
  return (
    <p className={styles.note} data-tone={tone}>
      {children}
    </p>
  )
}
