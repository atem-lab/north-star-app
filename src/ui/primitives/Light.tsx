// The light of work (D-453, D-479, docs/specs/waiting.md). The screen is black and white at rest; what is working has
// light on its own border, whatever its shape, and when the work ends that border lights in one colour: green, or red.
// Nothing else says "loading" on a control: no spinner beside it, no changed word, no tick or cross.
//
// Put it last inside the thing that works; that thing must be `position: relative` (or anything but static). It reads
// the host's size, its corner radius and its corner shape, so the light keeps to the host's own border.
// - `round` (the default): one stroke whose colours run into each other (cyan, blue, magenta, yellow, its tail fading)
//   going round the whole border at one pace, keeping to its square, round or squircle corners.
// - `strip`: only the bottom border, its colours flowing along it; it curves up into round corners as the border does.
// States:
// - `work`: running, for as long as the work goes on.
// - `well` / `ill`: how it ended: the whole border (or the strip) in that colour. `well` fades by itself after a moment;
//   `ill` stays until the person acts, the reason said in words beside it. The colour is never the only sign.
// - `off` (or not rendered): no light.
// `wide`: the host is as big as a panel (a docked column): a wider line, a slower lap over the longer way.
import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { tokenPx } from '../../styles/cssToken'
import styles from './Light.module.css'

export type LightState = 'off' | 'work' | 'well' | 'ill'
export type LightWay = 'round' | 'strip'

// SVG has no gradient along a path, so the stroke is short pieces of the border, each a colour between its
// neighbours' and a little longer than its step so no gap shows; the first few fade in, its tail.
const PIECES = 28
const TAIL = 6
const COLOURS = ['--work-4', '--work-3', '--work-2', '--work-1'] as const

// How far a bezier's handles reach along a corner of radius r, as a share of it: a circle's well-known 0.5523; a
// squircle's (`corner-shape: squircle`) corner bends nearer its point.
const HANDLE = { round: 0.5523, squircle: 0.86 } // tokens-ok: geometry constants, not design values

type Shape = { w: number; h: number; r: number; squircle: boolean }

// The border's path, from the top edge's middle clockwise, the line's middle `inset` in from the edge.
function outline({ w, h, r, squircle }: Shape, inset: number): string {
  const [x0, y0, x1, y1] = [inset, inset, w - inset, h - inset]
  const rr = Math.max(0, Math.min(r - inset, (x1 - x0) / 2, (y1 - y0) / 2))
  const k = rr * (1 - (squircle ? HANDLE.squircle : HANDLE.round))
  return [
    `M ${(x0 + x1) / 2} ${y0} H ${x1 - rr}`,
    `C ${x1 - k} ${y0} ${x1} ${y0 + k} ${x1} ${y0 + rr} V ${y1 - rr}`,
    `C ${x1} ${y1 - k} ${x1 - k} ${y1} ${x1 - rr} ${y1} H ${x0 + rr}`,
    `C ${x0 + k} ${y1} ${x0} ${y1 - k} ${x0} ${y1 - rr} V ${y0 + rr}`,
    `C ${x0} ${y0 + k} ${x0 + k} ${y0} ${x0 + rr} ${y0} Z`,
  ].join(' ')
}

// The host's box and corner, kept up to date as it changes size.
function useHostShape(el: RefObject<SVGSVGElement | null>, on: boolean): Shape | null {
  const [shape, setShape] = useState<Shape | null>(null)
  useLayoutEffect(() => {
    const host = el.current?.parentElement
    if (!on || !host) return
    const read = () => {
      const css = getComputedStyle(host)
      const w = host.offsetWidth
      const h = host.offsetHeight
      const r = Math.min(parseFloat(css.borderTopLeftRadius) || 0, w / 2, h / 2)
      const squircle = css.getPropertyValue('corner-shape').includes('squircle')
      setShape((s) => (s && s.w === w && s.h === h && s.r === r && s.squircle === squircle ? s : { w, h, r, squircle }))
    }
    read()
    const watch = new ResizeObserver(read)
    watch.observe(host)
    return () => watch.disconnect()
  }, [el, on])
  return shape
}

// Piece i's colour: between two of the four, and how far along; its strength (the tail's fade).
function pieceStyle(i: number): CSSProperties {
  const at = (i / (PIECES - 1)) * (COLOURS.length - 1)
  const a = Math.min(COLOURS.length - 2, Math.floor(at))
  return { '--i': i, '--from': `var(${COLOURS[a]})`, '--to': `var(${COLOURS[a + 1]})`, '--mix': `${Math.round((at - a) * 100)}%`, '--fade': Math.min(1, (i + 1) / TAIL) } as CSSProperties
}

export function Light({ state, wide, way = 'round' }: { state: LightState; wide?: boolean; way?: LightWay }) {
  const ref = useRef<SVGSVGElement>(null)
  const shape = useHostShape(ref, state !== 'off' && way === 'round')
  if (state === 'off') return null
  if (way === 'strip') return <span className={styles.strip} data-light={state} data-wide={wide || undefined} aria-hidden />
  // The line's middle on the border's middle: half the line in from the edge.
  const d = shape ? outline(shape, tokenPx(wide ? '--work-line-wide' : '--work-line') / 2) : ''
  const ended = state !== 'work'
  return (
    <svg /* kit-ok: a picture, not an icon: the light running round its host */ ref={ref} className={styles.light} data-light={state} data-wide={wide || undefined} style={{ '--pieces': PIECES } as CSSProperties} aria-hidden>
      {d && (ended ? <path d={d} /> : Array.from({ length: PIECES }, (_, i) => <path key={i} d={d} pathLength={100} style={pieceStyle(i)} />))}
    </svg>
  )
}
