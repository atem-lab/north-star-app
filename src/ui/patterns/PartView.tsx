// A part drawn (D-458, docs/specs/loads.md; state/part.ts): the one way later code shows on a page.
// - `wait`: what stands there while the code comes (`Soft` in its place, `Loading` for a line, a curtain hold for a
//   whole page). A part already here draws at once, with no wait drawn for a frame.
// - `failed`: what a fetch that failed shows. `says` (default): it stays and says so (D-453); `throws`: handed to the
//   page's error boundary (a whole page); `nothing`: the page does without it.
// - `className`: a box round what came, which then comes into focus (D-453) if it was waited for. Without it nothing
//   is put round the part and nothing moves.
// No Suspense: React holds a Suspense's fallback for about 300 ms even when the code comes at once.
import { useEffect, useState, type ReactNode } from 'react'
import type { Part } from '../../state/part'
import { useArrived } from '../foundation/arrived'
import enter from '../foundation/Enter.module.css'
import styles from './PartView.module.css'

type Got<M> = { here: M | null; failed: unknown }

// The part once it is here; `failed` when its fetch failed (asked for anew when the part or `again` changes).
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

type Props<M> = {
  of: Part<M>
  wait: ReactNode
  failed?: 'says' | 'throws' | 'nothing'
  className?: string
  children: (part: M) => ReactNode
}

export function PartView<M>({ of, wait, failed = 'says', className, children }: Props<M>) {
  const { here, failed: error } = usePart(of)
  const arrived = useArrived(!here && !error)
  if (error) {
    if (failed === 'throws') throw error
    if (failed === 'nothing') return null
    return (
      <p className={styles.failed} role="alert">
        This couldn’t be fetched. Check your connection, then open it again.
      </p>
    )
  }
  if (!here) return <>{wait}</>
  if (!className) return <>{children(here)}</>
  return <div className={arrived ? `${className} ${enter.focus}` : className}>{children(here)}</div>
}
