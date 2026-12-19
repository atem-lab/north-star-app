// Choosing the part a piece shows (D-521, docs/specs/media.md §8e): a picture whole in its piece with the kept part in
// handles (Cropper), or a recording's whole wave with a handle at each end (Clipper). Enter, `keep` or a press outside
// keeps it, Escape goes back; `the whole …` puts it back. Only this piece changes: the item stays whole in Docs, which
// the line says, since a part is no way to hide the rest. By keyboard: the arrows move what has the focus.
import { useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import type { WithId } from '../../../data/hooks'
import type { Piece } from '../../../data/model'
import { useFileUrl, type Doc } from '../../../data/documents'
import { PIECE_MIN, showPart } from '../../../data/pieces'
import { clipKept, clipTo, cropBy, cropKept, partIn, partSize, inClip, type Clip, type Crop } from '../../../model/parts'
import { SPOT_STEP } from '../../../model/pins'
import { clock } from '../../../model/words'
import { dragPointer } from '../../../ui/foundation/dragPointer'
import { useDismiss } from '../../../ui/foundation/useDismiss'
import { Button } from '../../../ui/primitives/Button'
import { PiecePauseIcon, PiecePlayIcon } from '../../../ui/primitives/hudIcons'
import { Wave } from '../../../ui/primitives/Wave'
import { useWs } from '../canvas/context'
import { stopParting } from './parting'
import { playOrPause, useSound } from './playing'
import styles from './Parts.module.css'

const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const
const TALLEST = 1200 // tokens-ok: as tall as a picture's piece is made (data/pieces.ts)
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

// What both share: a press outside or Enter keeps, Escape drops; the line and the buttons at the foot.
function Parting({ children, whole, says, onWhole, keep }: { children: ReactNode; whole: string; says: ReactNode; onWhole: () => void; keep: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  useDismiss(root, (why) => (why === 'escape' ? stopParting() : keep()), { escape: true })
  return (
    <div
      ref={root}
      className={styles.parting}
      data-parting
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') return
        // The canvas hears none of it (its own arrows and letters).
        e.stopPropagation()
        if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') keep()
      }}
    >
      {children}
      <div className={styles.band}>
        <span className={styles.says}>{says}</span>
        <Button onClick={onWhole}>{whole}</Button>
        <Button tone="main" onClick={keep}>
          keep
        </Button>
      </div>
    </div>
  )
}

export function Cropper({ d, piece }: { d: WithId<Doc>; piece: WithId<Piece> }) {
  const { wid } = useWs()
  const url = useFileUrl(d.path)
  const [crop, setCrop] = useState<Crop>(piece.crop ?? { x: 0, y: 0, w: 1, h: 1 })
  const stage = useRef<HTMLDivElement>(null)
  const kept = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  useLayoutEffect(() => {
    const el = stage.current!
    const look = () => setSize({ w: el.offsetWidth, h: el.offsetHeight })
    const ro = new ResizeObserver(look)
    look()
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const at = size && partIn(size.w, size.h, d).part
  const there = !!at
  useLayoutEffect(() => {
    if (there) kept.current?.focus({ preventScroll: true })
  }, [there])
  const keep = (c: Crop | null = cropKept(crop)) => {
    stopParting()
    if (JSON.stringify(c ?? null) === JSON.stringify(piece.crop ?? null)) return
    // The piece takes the part's shape, as wide as it is, its spine's room apart.
    const part = partSize(d, c ?? undefined)
    const face = stage.current!.offsetWidth
    const h = Math.round(Math.min(TALLEST, Math.max(PIECE_MIN.h, (face * part.h) / part.w)))
    void showPart(wid, piece.id, { crop: c }, { w: piece.w, h })
  }
  const drag = (handle: string) => (e: React.PointerEvent<HTMLElement>) => {
    const r = stage.current!.getBoundingClientRect()
    // Screen px to a share of the picture, whatever the canvas's zoom.
    const k = r.width / stage.current!.offsetWidth
    const [x, y, from] = [e.clientX, e.clientY, crop]
    dragPointer(e, (ev) => setCrop(cropBy(from, handle, (ev.clientX - x) / k / at!.w, (ev.clientY - y) / k / at!.h)))
  }
  const key = (e: ReactKeyboardEvent) => {
    const by = ARROWS[e.key]
    if (!by) return
    e.preventDefault()
    setCrop((c) => cropBy(c, e.shiftKey ? 'se' : 'move', by[0] * SPOT_STEP, by[1] * SPOT_STEP))
  }
  return (
    <Parting whole="the whole picture" onWhole={() => keep(null)} keep={() => keep()} says="Only this piece shows less: everyone can still open the whole picture.">
      <div ref={stage} className={styles.stage}>
        {url && <img className={styles.picture} src={url} alt={d.title} draggable={false} />}
        {at && (
          <div className={styles.over} style={{ left: at.x, top: at.y, width: at.w, height: at.h }}>
            <div
              ref={kept}
              className={styles.kept}
              role="group"
              tabIndex={0}
              aria-label="The part shown: the arrows move it, with Shift they size it, Enter keeps it"
              style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
              onPointerDown={drag('move')}
              onKeyDown={key}
            >
              {HANDLES.map((h) => (
                <i key={h} className={styles.handle} data-at={h} onPointerDown={drag(h)} aria-hidden />
              ))}
            </div>
          </div>
        )}
      </div>
    </Parting>
  )
}

export function Clipper({ d, piece }: { d: WithId<Doc>; piece: WithId<Piece> }) {
  const { wid } = useWs()
  const length = d.duration ?? 0
  const [clip, setClip] = useState<Clip>(piece.clip ?? { start: 0, end: length })
  const wave = useRef<HTMLDivElement>(null)
  const first = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => first.current?.focus({ preventScroll: true }), [])
  const at = useSound((s) => (s.d?.id === d.id ? s.at : 0))
  const playing = useSound((s) => s.d?.id === d.id && s.playing)
  const keep = (c: Clip | null = clipKept(clip, length)) => {
    stopParting()
    if (JSON.stringify(c ?? null) !== JSON.stringify(piece.clip ?? null)) void showPart(wid, piece.id, { clip: c })
  }
  const end = (which: 'start' | 'end') => {
    const key = (e: ReactKeyboardEvent) => {
      const by = e.key === 'PageUp' ? 10 : e.key === 'PageDown' ? -10 : (ARROWS[e.key]?.[0] || -(ARROWS[e.key]?.[1] ?? 0)) // tokens-ok: seconds
      if (!by) return
      e.preventDefault()
      setClip((c) => clipTo(c, which, c[which] + by, length))
    }
    return (
      <div
        ref={which === 'start' ? first : undefined}
        className={styles.end}
        data-at={which}
        role="slider"
        tabIndex={0}
        aria-label={which === 'start' ? 'Where it starts' : 'Where it ends'}
        aria-valuemin={0}
        aria-valuemax={length}
        aria-valuenow={clip[which]}
        aria-valuetext={clock(clip[which])}
        style={{ left: `${(clip[which] / length) * 100}%` }}
        onPointerDown={(e) =>
          dragPointer(e, (ev) => {
            const r = wave.current!.getBoundingClientRect()
            setClip((c) => clipTo(c, which, ((ev.clientX - r.x) / r.width) * length, length))
          })
        }
        onKeyDown={key}
      />
    )
  }
  return (
    <Parting
      whole="the whole recording"
      onWhole={() => keep(null)}
      keep={() => keep()}
      says={
        <>
          <b>
            {clock(clip.start)} – {clock(clip.end)}
          </b>{' '}
          Only this piece plays less: everyone can still hear the whole.
        </>
      }
    >
      <div className={styles.ends}>
        <Button icon size="lg" tone="main" label={playing ? 'pause' : 'play the part'} onClick={() => playOrPause(d, clip)}>
          {playing ? <PiecePauseIcon /> : <PiecePlayIcon />}
        </Button>
        <div ref={wave} className={styles.waveBox}>
          <Wave className={styles.wave} peaks={d.peaks} at={inClip(at, clip) ? at : 0} length={length} />
          <i className={styles.out} style={{ left: 0, width: `${(clip.start / length) * 100}%` }} />
          <i className={styles.out} style={{ right: 0, width: `${(1 - clip.end / length) * 100}%` }} />
          {end('start')}
          {end('end')}
        </div>
      </div>
    </Parting>
  )
}
