// An item's pins (D-521, docs/specs/media.md §8e): a small square with its number on each spot of a picture, under each
// moment of a recording's wave, in the colour of who put it, at the screen's own size; a magenta lamp when something new
// is said in it. A press opens its conversation in Talk (a recording goes to that moment, not playing); pressed again it
// closes. Too small on the screen (`data-small` on the piece) they are one count. And putting one: the picture waits
// for a press on the spot, or the arrows and Enter. Also what a pin is about, for its conversation (PinAbout).
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import type { WithId } from '../../../data/hooks'
import type { Thread, ThreadPin } from '../../../data/model'
import { useFileUrl, type Doc } from '../../../data/documents'
import { useShot } from '../../../data/shots'
import { useReads } from '../../../data/threads'
import { pinsOn, pinsShown, share, SPOT_STEP, type Box } from '../../../model/pins'
import { inClip, partIn, type Clip, type Crop } from '../../../model/parts'
import { shotDays, shotPicture } from '../../../model/shots'
import { isNew } from '../../../model/talk'
import { clock, plural } from '../../../model/words'
import { useDismiss } from '../../../ui/foundation/useDismiss'
import { Button } from '../../../ui/primitives/Button'
import { PlayIcon } from '../../../ui/icons/icons'
import { useWs } from '../canvas/context'
import { closeThread, myUid, openThread, useThreadView, usePersonColor } from '../threads/Threads'
import { pinAt, stopPinning, usePinning } from './pinning'
import { goToMoment, playFrom } from './playing'
import { useRoom } from './useRoom'
import styles from './Pins.module.css'

const VIEW = 0.4 // tokens-ok: how much of a picture's width its conversation shows round the spot

// `crop`, `clip`: the part shown here; a pin outside it isn't drawn, but the one count has it.
export function Pins({ d, length, crop, clip }: { d: WithId<Doc>; length?: number; crop?: Crop; clip?: Clip }) {
  const { wid, threads } = useWs()
  const me = myUid()
  const seen = useReads(wid, me || null).data?.seen
  const show = useThreadView((s) => s.show)
  const openId = useThreadView((s) => s.openId)
  const draft = useThreadView((s) => (s.draft?.on === 'media' && s.draft.targetId === d.id ? s.draft.pin : undefined))
  const pinning = usePinning((s) => s.doc === d.id)
  const colorOf = usePersonColor()
  // The layer's size, for where the picture stands whole in it.
  const box = useRef<HTMLSpanElement>(null)
  const size = useRoom(box)
  const at = size && partIn(size.w, size.h, d, crop)
  const shown = clip ?? { start: 0, end: length ?? 0 }
  const place = (pin: ThreadPin): CSSProperties | null =>
    't' in pin
      ? shown.end > shown.start && inClip(pin.t, clip)
        ? { left: `${Math.min(1, (pin.t - shown.start) / (shown.end - shown.start)) * 100}%`, top: '100%' }
        : null
      : at && (!crop || (pin.x >= crop.x && pin.x <= crop.x + crop.w && pin.y >= crop.y && pin.y <= crop.y + crop.h))
        ? { left: at.whole.x + pin.x * at.whole.w, top: at.whole.y + pin.y * at.whole.h }
        : null
  const all = pinsShown(pinsOn(threads, d.id), d.shot)
  const open = all.filter((p) => !p.t.resolved)
  const fresh = (t: WithId<Thread>) => isNew(t, seen, t.id, me)
  const press = (t: WithId<Thread>) => {
    if (t.id === openId) return closeThread()
    openThread(t.id)
    if (t.pin && 't' in t.pin) goToMoment(d, t.pin.t)
  }
  const newest = [...open].sort((a, b) => Number(fresh(b.t)) - Number(fresh(a.t)) || b.t.lastAt - a.t.lastAt)[0]
  return (
    <span ref={box} className={styles.pins}>
      {show &&
        open.map(({ t, n }) => {
          const where = place(t.pin!)
          return (
            where && (
              <button /* kit-ok: a pin on the spot it's about, as a conversation's chip is under its thing (D-192) */
                key={t.id}
                type="button"
                className={styles.pin}
                data-screen-sized
                data-open={t.id === openId || undefined}
                data-new={fresh(t) || undefined}
                style={{ ...where, '--who': colorOf(t.uid) } as CSSProperties}
                title={`${t.lastName ?? t.name}: ${t.lastText ?? ''}`}
                aria-label={`Pin ${n}${'t' in t.pin! ? ` at ${clock(t.pin!.t)}` : ''}, ${plural(t.count, 'message')}${fresh(t) ? ', new' : ''}`}
                onPointerDown={(e) => e.stopPropagation()}
                onDoubleClick={(e) => e.stopPropagation()}
                onClick={() => press(t)}
              >
                {n}
              </button>
            )
          )
        })}
      {show && newest && (
        <button /* kit-ok: the same, all of them as one while the piece is too small for each */
          type="button"
          className={styles.count}
          data-screen-sized
          data-new={fresh(newest.t) || undefined}
          aria-label={`${plural(open.length, 'pin')} on ${d.title}`}
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          onClick={() => press(newest.t)}
        >
          {open.length}
        </button>
      )}
      {draft && ('t' in draft || draft.shot === d.shot?.id) && place(draft) && <span className={styles.pin} data-screen-sized data-draft style={{ ...place(draft), '--who': colorOf(me) } as CSSProperties} aria-hidden />}
      {pinning && at && d.kind === 'image' && <Spot d={d} at={at.part} crop={crop} />}
    </span>
  )
}

// The picture waiting for its spot: a cross follows the pointer or the arrows.
function Spot({ d, at, crop }: { d: WithId<Doc>; at: Box; crop?: Crop }) {
  // In the middle; on a page taller than the screen, where it's seen.
  const [spot, setSpot] = useState(() => ({ x: 0.5, y: share(Math.min(0.5, at.w / at.h / 3)) }))
  const el = useRef<HTMLButtonElement>(null)
  useDismiss(el, stopPinning, { escape: true })
  useLayoutEffect(() => el.current?.focus({ preventScroll: true }), [])
  // The spot is a share of what's shown; the pin, of the whole picture.
  const put = (s: { x: number; y: number }) => pinAt(d.id, { ...(crop ? { x: share(crop.x + s.x * crop.w), y: share(crop.y + s.y * crop.h) } : s), ...(d.shot && { shot: d.shot.id }) })
  const under = (e: React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: share((e.clientX - r.x) / r.width), y: share((e.clientY - r.y) / r.height) }
  }
  return (
    <button /* kit-ok: the picture itself, pressed where the pin goes */
      ref={el}
      type="button"
      className={styles.spot}
      style={{ left: at.x, top: at.y, width: at.w, height: at.h }}
      aria-label={`Where on ${d.title}: the arrows move the spot, Enter puts the pin there`}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerMove={(e) => setSpot(under(e))}
      // Enter presses it too (no place of the pointer's then): where the cross is.
      onClick={(e) => put(e.detail ? under(e) : spot)}
      onKeyDown={(e) => {
        const by = { ArrowLeft: [-SPOT_STEP, 0], ArrowRight: [SPOT_STEP, 0], ArrowUp: [0, -SPOT_STEP], ArrowDown: [0, SPOT_STEP] }[e.key]
        if (e.key !== 'Escape') e.stopPropagation()
        if (!by) return
        e.preventDefault()
        setSpot((s) => ({ x: share(s.x + by[0]), y: share(s.y + by[1]) }))
      }}
    >
      <span className={styles.cross} data-screen-sized style={{ left: `${spot.x * 100}%`, top: `${spot.y * 100}%` }} aria-hidden />
    </button>
  )
}

// What a pin is about, over its conversation: the picture round the spot with the spot marked, or the moment to play from.
export function PinAbout({ d, pin }: { d: WithId<Doc>; pin: ThreadPin }) {
  return (
    <div className={styles.about}>
      {'t' in pin ? (
        <Button onClick={() => playFrom(d, pin.t)}>
          <PlayIcon /> play from {clock(pin.t)}
        </Button>
      ) : pin.shot ? (
        <OnShot d={d} pin={pin} shot={pin.shot} />
      ) : (
        <Round d={d} x={pin.x} y={pin.y} />
      )}
      {!d.shared && <p className={styles.aside}>Not shared now: only you see what it’s on.</p>}
    </div>
  )
}

// On one of a link's pictures (D-526): that one, and its day, whichever is the newest now.
function OnShot({ d, pin, shot }: { d: WithId<Doc>; pin: { x: number; y: number }; shot: string }) {
  const { wid } = useWs()
  const { data, isLoading } = useShot(wid, d.id, shot)
  if (isLoading) return null
  if (!data) return <p className={styles.aside}>The picture it was on is deleted.</p>
  return (
    <>
      <Round d={shotPicture(d, { ...data, id: shot })} x={pin.x} y={pin.y} />
      <p className={styles.aside}>As it looked on {shotDays([{ id: shot, at: data.at }]).get(shot)}</p>
    </>
  )
}

function Round({ d, x, y }: { d: WithId<Doc>; x: number; y: number }) {
  const url = useFileUrl(d.path)
  if (!d.width || !d.height) return null
  const w = d.width * VIEW
  const h = Math.min(d.height, w / 2)
  const within = (at: number, size: number, all: number) => Math.min(Math.max(0, all - size), Math.max(0, at - size / 2))
  return (
    <svg /* kit-ok: a picture, not an icon: the spot on a picture */ className={styles.round} viewBox={`${within(x * d.width, w, d.width)} ${within(y * d.height, h, d.height)} ${w} ${h}`} role="img" aria-label={`The spot on ${d.title}`}>
      {url && <image href={url} width={d.width} height={d.height} />}
      <circle cx={x * d.width} cy={y * d.height} r={w / 24} />
    </svg>
  )
}
