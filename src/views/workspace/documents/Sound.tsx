// A recording (D-519, docs/specs/media.md §8d): its play, its wave (a press goes there) and its time. `face` fills its
// piece on the canvas, with its name and who made it; without it, it stands in a document's page. At rest it is only
// numbers, its file not read. `still`: a picture of it (the finder's preview).
import type { WithId } from '../../../data/hooks'
import type { Doc } from '../../../data/documents'
import { clock } from '../../../model/words'
import { ago } from '../../../ui/foundation/ago'
import { Button } from '../../../ui/primitives/Button'
import { Lamp } from '../../../ui/primitives/Lamp'
import { Wave } from '../../../ui/primitives/Wave'
import { PiecePauseIcon, PiecePlayIcon } from '../../../ui/primitives/hudIcons'
import { jumpTo, playOrPause, useSound } from './playing'
import { soundPlayer } from './documents.parts'
import { PinLayer } from './PinLayer'
import { momentOf, pinAt } from './pinning'
import { canPin } from '../../../model/pins'
import styles from './Sound.module.css'

export function Sound({ d, me, face, still }: { d: WithId<Doc>; me?: string; face?: boolean; still?: boolean }) {
  const mine = useSound((s) => s.d?.id === d.id)
  const at = useSound((s) => (s.d?.id === d.id ? s.at : (s.left[d.id] ?? 0)))
  const length = useSound((s) => (s.d?.id === d.id && s.length ? s.length : (d.duration ?? 0)))
  const playing = useSound((s) => s.d?.id === d.id && s.playing)
  const state = useSound((s) => (s.d?.id === d.id ? s.state : 'ready'))
  const why = useSound((s) => (s.d?.id === d.id ? s.why : undefined))
  return (
    <div className={styles.sound} data-face={face || undefined}>
      {face && <p className={styles.title}>{d.title}</p>}
      <div className={styles.row}>
        {!still && (
          <Button
            icon
            size="lg"
            tone="main"
            className={styles.play}
            label={playing ? 'pause' : 'play'}
            working={mine && state === 'coming'}
            onPointerEnter={soundPlayer.ahead}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => playOrPause(d)}
          >
            {playing ? <PiecePauseIcon /> : <PiecePlayIcon />}
          </Button>
        )}
        <span className={styles.waveBox}>
          <Wave className={styles.wave} peaks={d.peaks} at={at} length={length} label={`where ${d.title} is`} onJump={still ? undefined : (s) => jumpTo(d, s)} />
          <PinLayer d={d} length={length} still={still} />
        </span>
      </div>
      <p className={styles.foot}>
        {mine && state === 'failed' ? (
          <span role="alert" className={styles.why}>
            <Lamp /> {why}
          </span>
        ) : (
          <>
            <span>
              {at > 0 || mine ? `${clock(at)} / ` : ''}
              {length ? clock(length) : 'length not known'}
            </span>
            {!face && !still && length > 0 && canPin(d) && <Button onClick={() => pinAt(d.id, { t: momentOf(d.id) })}>comment at {clock(at)}</Button>}
            {face && (
              <span>
                {d.uid === me ? 'you' : d.name} · {ago(d.createdAt)}
              </span>
            )}
          </>
        )}
      </p>
    </div>
  )
}
