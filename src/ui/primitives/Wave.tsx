// A sound's wave (D-519, docs/specs/media.md §8d): how loud it is along its length as bars, the part played in its
// colour and the rest faint; with `onJump` a press goes there, a drag follows, and to the keyboard and screen readers it
// is a slider (arrows five seconds, Page Up/Down a tenth, Home, End). With no bars known it is a plain line, still a
// place to press. `live`: one being made, its newest bar last at the right, nothing to press.
// `--wave-on` is the played part's colour (the page's strongest ink unless its caller says).
import { useState, type CSSProperties } from 'react'
import { waveOf } from '../../model/wave'
import { clock } from '../../model/words'
import styles from './Wave.module.css'

const BARS = 72 // tokens-ok: how many bars a wave is drawn with, whatever was kept
const STEP = 5 // tokens-ok: seconds an arrow key moves

type Props = {
  peaks?: readonly number[]
  // Where it is, and how long, in seconds.
  at?: number
  length?: number
  label?: string
  onJump?: (seconds: number) => void
  live?: boolean
  className?: string
}

// One path: a bar a slot, from the middle out; at least a dot, so silence reads as silence.
function pathOf(values: readonly number[], slots: number) {
  const from = slots - values.length
  return values.map((v, i) => `M${from + i + 0.5} ${50 - Math.max(2, v / 2)}v${Math.max(4, v)}`).join('')
}

export function Wave({ peaks, at = 0, length = 0, label = 'where it is', onJump, live, className }: Props) {
  const [held, setHeld] = useState<number | null>(null)
  const now = held ?? at
  const share = length > 0 ? Math.min(1, now / length) : 0
  const bars = live ? (peaks ?? []).slice(-BARS) : peaks?.length ? waveOf(peaks, BARS) : null
  const slots = live ? BARS : (bars?.length ?? 1)
  const d = bars ? pathOf(bars, slots) : 'M0 50h1'
  const jump = (to: number) => onJump?.(Math.min(length, Math.max(0, to)))
  return (
    <span className={[styles.wave, className].filter(Boolean).join(' ')} style={{ '--played': share } as CSSProperties} data-live={live || undefined} data-line={!bars || undefined}>
      <svg /* kit-ok: a picture, not an icon: a recording's wave */ viewBox={`0 0 ${slots} 100`} preserveAspectRatio="none" aria-hidden>
        <path d={d} />
      </svg>
      {!live && (
        <svg /* kit-ok: a picture, not an icon: a recording's wave */ className={styles.played} viewBox={`0 0 ${slots} 100`} preserveAspectRatio="none" aria-hidden>
          <path d={d} />
        </svg>
      )}
      {onJump && length > 0 && (
        <input /* kit-ok: the wave's own slider, unseen over its bars, as Slider's */
          type="range"
          className={styles.input}
          aria-label={label}
          aria-valuetext={`${clock(now)} of ${clock(length)}`}
          min={0}
          max={length}
          step="any"
          value={now}
          onPointerDown={(e) => e.stopPropagation()}
          onChange={(e) => {
            const to = Number(e.currentTarget.value)
            // Held by the pointer it only follows; let go, it goes there.
            if (held === null) jump(to)
            else setHeld(to)
          }}
          onPointerDownCapture={() => setHeld(at)}
          onPointerUp={() => (held !== null && jump(held), setHeld(null))}
          onPointerCancel={() => setHeld(null)}
          onKeyDown={(e) => {
            const by = { ArrowRight: STEP, ArrowUp: STEP, ArrowLeft: -STEP, ArrowDown: -STEP, PageUp: length / 10, PageDown: -length / 10 }[e.key]
            if (by === undefined && e.key !== 'Home' && e.key !== 'End') return
            e.preventDefault()
            e.stopPropagation()
            jump(by !== undefined ? at + by : e.key === 'Home' ? 0 : length)
          }}
        />
      )}
    </span>
  )
}
