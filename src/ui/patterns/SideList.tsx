// A page's side list (D-404): groups of pages under a caps name, each a row, the one you're on filled. The backoffice's
// menu (D-434) is this on the page's ground; Settings' (D-491) is it `on="paper"`, in the window's side head: each
// page's name in the controls' caps, a line under it when something there is worth a glance (`note`: who is signed in,
// someone waiting, a key missing), the one you're on an ink block. On a narrow screen it turns into a row of tabs above the page (no group names, no notes).
import type { ReactNode } from 'react'
import styles from './SideList.module.css'

export type SideListItem<T extends string> = { id: T; label: string; extra?: ReactNode; note?: ReactNode }
export type SideListGroup<T extends string> = { name: string; aside?: string; items: SideListItem<T>[] }

type Props<T extends string> = {
  label: string
  groups: SideListGroup<T>[]
  current: T
  onPick: (id: T) => void
  className?: string
  // On the page's ground (the backoffice) or on paper (a window's side head).
  on?: 'ground' | 'paper'
  // Extra attributes for the nav (a lesson's anchor).
  data?: Record<string, string>
}

export function SideList<T extends string>({ label, groups, current, onPick, className, on = 'ground', data }: Props<T>) {
  return (
    <nav className={[styles.nav, className].filter(Boolean).join(' ')} data-on={on} aria-label={label} {...data}>
      {groups.map((g) =>
        g.items.length === 0 ? null : (
          <div key={g.name} className={styles.group}>
            <span className={styles.groupLabel}>
              {g.name}
              {g.aside && <span className={styles.groupAside}>{g.aside}</span>}
            </span>
            <ul className={styles.list}>
              {g.items.map((p) => (
                <li key={p.id}>
                  {/* A page link in a list (aria-current), moved from Settings: Button's pill is a control, Tabs a tablist. */}
                  <button className={styles.item} /* kit-ok: the side list's own row */ aria-current={p.id === current ? 'page' : undefined} onClick={() => onPick(p.id)}>
                    <span className={styles.itemName}>
                      {p.label}
                      {p.extra}
                    </span>
                    {typeof p.note === 'string' ? <SideNote>{p.note}</SideNote> : p.note}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ),
      )}
    </nav>
  )
}

// What's worth a glance under a page's name (on paper): quiet, or bold when something waits there (`waits`).
export function SideNote({ waits, children }: { waits?: boolean; children: ReactNode }) {
  return (
    <span className={styles.note} data-waits={waits || undefined}>
      {children}
    </span>
  )
}
