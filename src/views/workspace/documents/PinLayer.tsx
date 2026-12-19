// Where an item's pins stand (D-521): a layer over a picture, or over a recording's wave, that says which document it is
// and its shape (pinning.ts reads a press off it). What draws the pins is fetched only once there is one, or one is being
// put; `c` hides them with the other comments. A thing that can't be pinned (its author's alone, a PDF) has no layer.
import type { WithId } from '../../../data/hooks'
import type { Doc } from '../../../data/documents'
import { canPin, pinsOn } from '../../../model/pins'
import { PartView } from '../../../ui/patterns/PartView'
import { useWs } from '../canvas/context'
import { useThreadView } from '../threads/threadView'
import { pinsPart } from './documents.parts'
import { usePinning } from './pinning'
import styles from './PinLayer.module.css'

// `length`: a recording's, in seconds. `still`: only looked at (the finder's preview), nothing on it.
export function PinLayer({ d, length, still }: { d: WithId<Doc>; length?: number; still?: boolean }) {
  const { threads } = useWs()
  const show = useThreadView((s) => s.show)
  const drafted = useThreadView((s) => s.draft?.on === 'media' && s.draft.targetId === d.id)
  const pinning = usePinning((s) => s.doc === d.id)
  if (still || !canPin(d)) return null
  const any = drafted || pinning || (show && pinsOn(threads, d.id).some((p) => !p.t.resolved))
  const wave = d.kind === 'audio'
  return (
    <span className={styles.layer} data-pins={d.id} data-on={wave ? 'wave' : 'picture'} data-w={wave ? length : d.width} data-h={wave ? undefined : d.height}>
      {any && <PartView of={pinsPart}>{(m) => <m.Pins d={d} length={length} />}</PartView>}
    </span>
  )
}
