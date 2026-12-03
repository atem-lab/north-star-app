// A part drawn (D-458, docs/specs/loads.md; state/part.ts): the one way later code shows on a page. What stands there
// while the code comes and what a failed fetch shows are the part's own (its declaration's `shows`), so they are the
// same wherever it is drawn and the gallery can show them for every part (this file's example, "every part").
// A part already here draws at once, with no wait drawn for a frame.
// - `className`: a box round what came, which then comes into focus (D-453) if it was waited for. Without it nothing
//   is put round the part and nothing moves.
// No Suspense: React holds a Suspense's fallback for about 300 ms even when the code comes at once.
import { useEffect, useState, type ReactNode } from 'react'
import type { Part } from '../../state/part'
import { useHoldCurtain } from '../../state/curtain'
import { useArrived } from '../foundation/arrived'
import enter from '../foundation/Enter.module.css'
import { Loading } from '../primitives/Loading'
import { Soft } from '../primitives/Soft'
import styles from './PartView.module.css'

type Got<M> = { here: M | null; failed: unknown }

// The part once it is here; `failed` when its fetch failed.
export function usePart<M>(of: Part<M>): Got<M> {
  const [got, setGot] = useState<Got<M> & { of: Part<M> }>(() => ({ of, here: of.now(), failed: null }))
  // Another part in the same place starts over.
  const cur = got.of === of ? got : { of, here: of.now(), failed: null }
  if (cur !== got) setGot(cur)
  const missing = !cur.here && !cur.failed
  useEffect(() => {
    if (!missing) return
    let on = true
    of.load().then(
      (here) => on && setGot({ of, here, failed: null }),
      (failed: unknown) => on && setGot({ of, here: null, failed: failed ?? new Error('failed') }),
    )
    return () => void (on = false)
  }, [of, missing])
  return cur
}

function HoldCurtain({ name, says }: { name: string; says: string }) {
  useHoldCurtain(name, true, says)
  return null
}

// What stands in a part's place while its code comes. A part whose caller shows the wait draws nothing here.
export function PartWait({ of }: { of: Part<unknown> }) {
  const w = of.shows.waits
  if (w.as === 'curtain') return <HoldCurtain name={w.key} says={w.says} />
  if (w.as === 'soft') return <Soft label={w.says} lines={w.lines} />
  if (w.as === 'line') return <Loading label={w.says} />
  return null
}

// What a failed fetch shows when the part says so itself.
export function PartFailed() {
  return (
    <p className={styles.failed} role="alert">
      This couldn’t be fetched. Check your connection, then open it again.
    </p>
  )
}

export function PartView<M>({ of, className, children }: { of: Part<M>; className?: string; children: (part: M) => ReactNode }) {
  const { here, failed } = usePart(of)
  const arrived = useArrived(!here && !failed)
  if (failed) {
    if (of.shows.fails === 'throws') throw failed
    return of.shows.fails === 'says' ? <PartFailed /> : null
  }
  if (!here) return <PartWait of={of as Part<unknown>} />
  if (!className) return <>{children(here)}</>
  return <div className={arrived ? `${className} ${enter.focus}` : className}>{children(here)}</div>
}
