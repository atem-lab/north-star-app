// The light of work (D-453, docs/specs/waiting.md). The screen is black and white at rest; what is working has light
// running round its own edge, and when the work ends the light closes into a whole ring: green, or red. Nothing else
// says "loading" on a control: no spinner beside it, no changed word, no tick or cross.
//
// Put it last inside the thing that works; that thing must be `position: relative` (or anything but static) and must
// not clip what goes past its edge, or the glow is cut. Its round corners are the host's.
// - `ready`: nothing, until the host is pointed at or has the keyboard; then the light wakes (the main button's).
// - `work`: the stroke and its glow, for as long as the work goes on.
// - `well` / `ill`: how it ended. The caller takes `well` away after a moment; `ill` stays until the person acts, and
//   the reason is said in words beside it. The colour is never the only sign: the host's word changes too.
// - `off` (or not rendered): no light.
// `wide`: the host is as big as a panel (a docked column): a wider stroke, its glow kept on it, a slower turn.
import styles from './Light.module.css'

export type LightState = 'off' | 'ready' | 'work' | 'well' | 'ill'

export function Light({ state, wide }: { state: LightState; wide?: boolean }) {
  if (state === 'off') return null
  return <span className={styles.light} data-light={state} data-wide={wide || undefined} aria-hidden />
}
