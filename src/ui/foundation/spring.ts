// A thing that follows where it should be on a spring (D-535, the agent's orb), and the one loop that moves it: it runs
// only while something moves. `kick` starts it (or keeps it going) whenever what it follows may have changed; `frame`
// says whether it has more to do.
import { DUR } from './motionTokens'

export type Point = { x: number; y: number }
export type Spring = Point & { vx: number; vy: number }

// One step towards `to`: `k` how hard it pulls, `c` how much it is held back.
export function stepSpring(s: Spring, to: Point, dt: number, k: number, c: number): Spring {
  const vx = s.vx + ((to.x - s.x) * k - s.vx * c) * dt
  const vy = s.vy + ((to.y - s.y) * k - s.vy * c) * dt
  return { x: s.x + vx * dt, y: s.y + vy * dt, vx, vy }
}
export const springAtRest = (s: Spring, to: Point) => Math.hypot(to.x - s.x, to.y - s.y) < 0.3 && Math.hypot(s.vx, s.vy) < 3

// After the last kick it goes on this long even with nothing moving: what it follows may still be on its way by a CSS
// transition (the canvas riding the sheet).
const TAIL = DUR.slow + DUR.fast
const STEP = 1 / 30

export function springLoop(frame: (dt: number, now: number) => boolean) {
  let raf = 0
  let last = 0
  let until = 0
  const run = (now: number) => {
    const dt = last ? Math.min(STEP, (now - last) / 1000) : 1 / 60
    last = now
    const more = frame(dt, now)
    raf = more || now < until ? requestAnimationFrame(run) : 0
    if (!raf) last = 0
  }
  return {
    kick() {
      until = performance.now() + TAIL
      raf ||= requestAnimationFrame(run)
    },
    stop() {
      cancelAnimationFrame(raf)
      raf = 0
      last = 0
    },
  }
}
