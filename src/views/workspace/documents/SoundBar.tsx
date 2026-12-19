// What plays, at the foot (D-519): pause, its time, its name (a press goes to it), how fast, and `×`. There while a
// recording is up, playing or paused; it goes with the workspace (WorkspaceScreen's), and when its recording is deleted or unshared.
import { useEffect } from 'react'
import { clock } from '../../../model/words'
import { FootBar } from '../../../ui/patterns/FootBar'
import { Button } from '../../../ui/primitives/Button'
import { Lamp } from '../../../ui/primitives/Lamp'
import { CloseIcon, PiecePauseIcon, PiecePlayIcon } from '../../../ui/primitives/hudIcons'
import { useWs, useWsNow } from '../canvas/context'
import { canvasOf } from '../../../data/canvases'
import { useGoTo } from '../canvas/goTo'
import { PIECE_GLYPH } from '../canvas/glyphs'
import { usePlace } from '../places/placeStore'
import { readDoc } from './Documents'
import { nextSpeed, playOrPause, speedWord, stopSound, useSound } from './playing'
import styles from './SoundBar.module.css'

// One part: what plays, and this.
export { pause, playAt, seek, stop, toggle } from './soundPlayer'

export function SoundBar() {
  const { d, state, why, playing, at, length, speed, clip } = useSound()
  const { documents } = useWs()
  const now = useWsNow()
  const gone = !!d && !documents.some((x) => x.id === d.id)
  useEffect(() => {
    if (gone) stopSound()
  }, [gone])
  if (!d || gone) return null
  // To its piece on the canvas shown, else its page in a window.
  const go = () => {
    const { pieces, canvas } = now()
    const p = usePlace.getState().page || new URLSearchParams(window.location.search).has('focus') ? undefined : pieces.find((x) => x.docId === d.id && canvasOf(x) === canvas)
    if (!p) return readDoc(d.id)
    useGoTo.setState({ asked: { id: p.id, space: 'canvas', label: d.title, glyph: PIECE_GLYPH.media, box: { x: p.x, y: p.y, w: p.w, h: p.h }, whole: true } })
  }
  return (
    <FootBar
      label="What plays"
      note={
        state === 'failed' && (
          <span role="alert">
            <Lamp /> {why}
          </span>
        )
      }
    >
      <Button icon size="md" label={playing ? 'pause' : 'play'} working={state === 'coming'} onClick={() => playOrPause(d, clip)}>
        {playing ? <PiecePauseIcon /> : <PiecePlayIcon />}
      </Button>
      <span className={styles.time}>
        {clock(at)}
        {length ? ` / ${clock(length)}` : ''}
      </span>
      <Button link className={styles.name} onClick={go} title={`show ${d.title}`}>
        {d.title}
      </Button>
      <Button icon label={`speed ${speedWord(speed)}: faster`} onClick={nextSpeed}>
        {speedWord(speed)}
      </Button>
      <Button icon label="stop" onClick={stopSound}>
        <CloseIcon />
      </Button>
    </FootBar>
  )
}
