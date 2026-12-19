// A part drawn (D-458, docs/specs/loads.md; state/part.ts): the one way later code shows on a page. What stands there
// while the code comes and what a failed fetch shows are the part's own (its declaration's `shows`), so they are the
// same wherever it is drawn and the gallery can show them for every part (this file's example, "every part").
// A part already here draws at once, with no wait drawn for a frame.
// - `className`: a box round what came, which then comes into focus (D-453) if it was waited for. Without it nothing
//   is put round the part and nothing moves.
// - `around`: what stands round the wait and the failure, not round the part (a page's head with its way back).
// No Suspense: React holds a Suspense's fallback for about 300 ms even when the code comes at once.
import type { ReactNode } from 'react'
import type { Part } from '../../state/part'
import { useHoldCurtain, usePartHeld } from '../../state/curtain'
import { NOT_FETCHED } from '../../state/reload'
import { useArrived } from '../foundation/arrived'
import enter from '../foundation/Enter.module.css'
import { Loading } from '../primitives/Loading'
import { Soft } from '../primitives/Soft'
import { Button } from '../primitives/Button'
import { Failed } from './Failed'

function HoldCurtain({ name, says }: { name: string; says: string }) {
  useHoldCurtain(name, true, says)
  return null
}

// What stands in a part's place while its code comes. A part whose caller shows the wait draws nothing here.
// `shape`: a shaped part's page laid out soft (D-466), given by the place that draws it; without one, soft lines.
export function PartWait({ of, shape }: { of: Part<unknown>; shape?: ReactNode }) {
  const w = of.shows.waits
  if (w.as === 'curtain') return <HoldCurtain name={w.key} says={w.says} />
  if (w.as === 'soft') return <Soft label={w.says} lines={w.lines} />
  if (w.as === 'shaped')
    return shape ? (
      <div role="status" aria-label={w.says}>
        {shape}
      </div>
    ) : (
      <Soft label={w.says} />
    )
  if (w.as === 'line') return <Loading label={w.says} />
  return null
}

// What a failed fetch shows when the part says so itself (D-466): the red lamp, why, and a way to ask again.
export function PartFailed({ again }: { again?: () => void }) {
  return (
    <Failed says={NOT_FETCHED}>
      {again && (
        <Button size="sm" tone="main" onClick={again}>
          try again
        </Button>
      )}
    </Failed>
  )
}

export function PartView<M>({ of, className, shape, around = (what) => what, children }: { of: Part<M>; className?: string; shape?: ReactNode; around?: (what: ReactNode) => ReactNode; children: (part: M) => ReactNode }) {
  // The curtain's hold and a throw to the boundary are usePartHeld's, as for the app's pages.
  const { here, failed, again } = usePartHeld(of)
  const arrived = useArrived(!here && !failed)
  if (failed) return of.shows.fails === 'says' ? around(<PartFailed again={again} />) : null
  if (!here) return of.shows.waits.as === 'curtain' ? null : around(<PartWait of={of as Part<unknown>} shape={shape} />)
  if (!className) return <>{children(here)}</>
  return <div className={arrived ? `${className} ${enter.focus}` : className}>{children(here)}</div>
}
