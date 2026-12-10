// A part read as React state (D-458, state/part.ts): here, or failed. Apart from PartView (which draws the waits:
// soft lines, a line) so that what only needs the part itself, the app's pages behind the curtain, does not bring
// those along in the first load.
import { useEffect, useState } from 'react'
import type { Part } from '../../state/part'

type Got<M> = { here: M | null; failed: unknown }

// The part once it is here; `failed` when its fetch failed, and `again` to ask for it once more (D-466).
export function usePart<M>(of: Part<M>): Got<M> & { again: () => void } {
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
  return { ...cur, again: () => setGot({ of, here: null, failed: null }) }
}
