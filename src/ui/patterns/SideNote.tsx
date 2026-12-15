// What's worth a glance under a page's name in a side list on paper (D-491: Settings' who is signed in, people asking,
// no key yet): quiet, or bold when something waits there (`waits`). Its own file, so a page that only says one (a
// workspace's `no key yet`) doesn't bring the whole list with it.
import type { ReactNode } from 'react'
import styles from './SideNote.module.css'

export function SideNote({ waits, children }: { waits?: boolean; children: ReactNode }) {
  return (
    <span className={styles.note} data-waits={waits || undefined}>
      {children}
    </span>
  )
}
