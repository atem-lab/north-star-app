// One line at the bottom centre for what was just done, undone or redone (Q-013). Polite live region. With something to
// do from it (`go there`, D-302's session 2) it stays longer and takes that click.
// The same place holds the work that goes on in the background (D-453, src/state/work.ts): while there is any, it shows
// that instead, a line each, with the light of work round it; an ending is the light's ring and its words, and one that
// did not go well stays until it is sent away.
import { useEffect, useState } from 'react'
import { useHistory } from '../../data/history'
import { useWork } from '../../state/work'
import styles from './Toast.module.css'
import { Button } from '../primitives/Button'
import { CloseIcon } from '../primitives/hudIcons'
import { Light } from '../primitives/Light'
import { Spinner } from '../primitives/Spinner'
import { Lamp } from '../primitives/Lamp'

const SHOW_MS = 2600
const ACTION_MS = 6000

export function Toast() {
  const notice = useHistory((s) => s.notice)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!notice) return
    setVisible(true)
    const t = window.setTimeout(() => setVisible(false), notice.action ? ACTION_MS : SHOW_MS)
    return () => window.clearTimeout(t)
  }, [notice])

  const jobs = useWork((s) => s.jobs)
  const drop = useWork((s) => s.drop)
  if (jobs.length) {
    // While anything still works the light runs; once all have ended it is their ring, red if any did not go well.
    const working = jobs.some((j) => !j.ended)
    const ill = jobs.some((j) => j.ended === 'ill')
    return (
      <div className={styles.toast} data-visible data-work data-many={jobs.length > 1 || undefined} data-sheet role="status" aria-live="polite" data-learn="toast">
        {jobs.map((j) => (
          <span key={j.id} className={styles.job} data-ended={j.ended}>
            {!j.ended && <Spinner />}
            {/* What failed is said with the red lamp, as everywhere (D-466); the ring round the foot stays its end. */}
            {j.ended === 'ill' && <Lamp />}
            <span>{j.says}</span>
            {j.of !== undefined && (
              <span className={styles.far}>
                {j.done ?? 0} of {j.of}
              </span>
            )}
            {j.why && <span className={styles.far}>{j.why}</span>}
            {j.ended === 'ill' && (
              <Button icon aria-label="dismiss" title="dismiss" onClick={() => drop(j.id)}>
                <CloseIcon />
              </Button>
            )}
          </span>
        ))}
        <Light state={working ? 'work' : ill ? 'ill' : 'well'} />
      </div>
    )
  }

  return (
    <div className={styles.toast} data-visible={visible} data-sheet role="status" aria-live="polite" data-learn="toast">
      {notice?.text}
      {notice?.action && (
        <Button
          tone="primary"
          className={styles.action}
          tabIndex={visible ? 0 : -1}
          onClick={() => {
            setVisible(false)
            notice.action!.run()
          }}
        >
          {notice.action.label}
        </Button>
      )}
    </div>
  )
}
