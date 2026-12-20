// Where an item's pins stand (D-521): a layer over a picture, or over a recording's wave, that says which document it is
// and its shape (pinning.ts reads a press off it). What draws the pins is fetched only once there is one, or one is being
// put; `c` hides them with the other comments. A thing that can't be pinned (its author's alone, a PDF) has no layer.
import type { WithId } from '../../../data/hooks'
import type { Doc } from '../../../data/documents'
import { canPin, pinsOn, pinsShown } from '../../../model/pins'
import { partSize, type Part } from '../../../model/parts'
import { PartView } from '../../../ui/patterns/PartView'
import { useWs } from '../canvas/context'
import { useThreadView } from '../threads/threadView'
import { pinsPart } from './documents.parts'
import { usePinning } from './pinning'
import styles from './PinLayer.module.css'

// `length`: a recording's, in seconds. `part`: what of it is shown here (a piece's crop or clip). `still`: only looked at (the finder's preview), nothing on it.
export function PinLayer({ d, length, part, still }: { d: WithId<Doc>; length?: number; part?: Part; still?: boolean }) {
  const { threads } = useWs()
  const show = useThreadView((s) => s.show)
  const drafted = useThreadView((s) => s.draft?.on === 'media' && s.draft.targetId === d.id)
  const pinning = usePinning((s) => s.doc === d.id)
  if (still || !canPin(d)) return null
  const any = drafted || pinning || (show && pinsShown(pinsOn(threads, d.id), d.shot).some((p) => !p.t.resolved))
  const wave = d.kind === 'audio'
  const { crop, clip } = part ?? {}
  // What's shown of it, and where that starts in the whole: what a press on it is worked out from.
  const shown = wave ? { w: clip ? clip.end - clip.start : length, h: undefined } : partSize(d, crop)
  const from = wave ? [clip?.start ?? 0] : crop ? [crop.x, crop.y, crop.w, crop.h] : undefined
  return (
    <span className={styles.layer} data-pins={d.id} data-on={wave ? 'wave' : 'picture'} data-w={shown.w} data-h={shown.h} data-from={from?.join()} data-shot={d.shot?.id}>
      {any && <PartView of={pinsPart}>{(m) => <m.Pins d={d} length={length} crop={crop} clip={clip} />}</PartView>}
    </span>
  )
}
