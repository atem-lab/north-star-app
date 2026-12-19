// The bar at the foot for something going on while the app is used (D-519): what plays, what is being recorded. Where
// the toast shows, which stands over it while both are there; one at a time. `note` is a line over its row. Its name is
// read out (`label`); it never takes the focus by itself.
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { setPageValue } from '../foundation/pageValues'
import styles from './FootBar.module.css'

export function FootBar({ label, note, children }: { label: string; note?: ReactNode; children: ReactNode }) {
  const bar = useRef<HTMLElement>(null)
  // How much of the foot it takes, for the toast over it.
  useLayoutEffect(() => {
    const el = bar.current
    if (!el) return
    const say = new ResizeObserver(() => setPageValue('--foot-over', `${el.offsetHeight}px`))
    say.observe(el)
    return () => {
      say.disconnect()
      setPageValue('--foot-over', '0px')
    }
  }, [])
  return (
    <section ref={bar} className={styles.bar} aria-label={label} data-foot-bar data-sheet>
      {note && <p className={styles.note}>{note}</p>}
      <div className={styles.row}>{children}</div>
    </section>
  )
}
