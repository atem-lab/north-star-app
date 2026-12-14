// Loading curtain (D-025). While anything holds it, the page is hidden behind an exact copy of
// the flowing backdrop (same clock, same dim), so you only see the background, plus a small
// status in the bottom-right corner. When ready, the copy dissolves cell by cell in random order
// and the page "rebuilds" out of the background without it ever restarting.
// The copy is a canvas and a GPU context of its own, beside the backdrop's: it lies over the page while the backdrop lies
// under it, and a WebGL context draws into one canvas only (the kit's carve takes the canvas's own). It lives only
// while the curtain is up, and both read one clock and one dim (sceneClock.ts), so the two are one picture.
import type { Carve as KitBackdrop, MaskMode } from '@atem-lab/kit/carve.js'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useCurtain } from '../../state/curtain'
import { useKitBackdrop } from '../../backdrop/Backdrop'
import { isReducedMotion } from '../../state/motion'
import { stepBackdropDim } from '../../backdrop/sceneClock'
import styles from './Curtain.module.css'
import { Spinner } from '../primitives/Spinner'
import { faultPoint } from '../../situations/faults'

const SHOW_AFTER_MS = 250 // after the first load, ignore loads shorter than this
const SETTLE_MS = 150 // stay up until nothing has held the curtain for this long
const SWEEP_MS = 400 // time for every cell to flip

type Phase = 'covering' | 'covered' | 'revealing'

// The sweep runs inside the render loop so it stays in lockstep with the frames it masks.
type Sweep = { phase: Phase; startedAt: number }

// `field: false` when the background is switched off: the copy is then plain black cells (D-063).
export function Curtain({ field = true }: { field?: boolean }) {
  if (import.meta.env.DEV) faultPoint('curtain')
  const holds = useCurtain((s) => s.holds)
  const setRevealed = useCurtain((s) => s.setRevealed)
  const busy = Object.keys(holds).length > 0
  const status = Object.values(holds)[0]
  // Read as it draws: the line comes and goes with the holds, which draw it again.
  const reduced = isReducedMotion()

  const [mounted, setMounted] = useState(true)
  const sweep = useRef<Sweep>({ phase: 'covered', startedAt: 0 })
  // Dev-only: lets automation pin the sweep to an exact progress.
  if (import.meta.env.DEV) (window as unknown as { __sweep: typeof sweep }).__sweep = sweep
  const booting = useRef(true)
  const [revealing, setRevealing] = useState(false)
  // Until its first frame, the WebGL cover is transparent. On first load it starts solid black
  // (nothing is drawn yet anyway) so the page can't flash through while shaders compile.
  const cover = useRef<HTMLDivElement>(null)
  const drawn = useRef(false)
  const leaving = useRef(false)

  // A page that starts loading with the curtain down (going from one page to another) is not shown half made while
  // the curtain decides whether to come: it stays hidden (App's `revealed`) and its entrances wait, before any paint.
  useLayoutEffect(() => {
    if (busy && !mounted) setRevealed(false)
  }, [busy, mounted, setRevealed])

  useEffect(() => {
    // Loaded before the curtain came: the page builds at once, no cover.
    if (!mounted && !busy) return setRevealed(true)
    if (mounted && !revealing && !busy) {
      // No floor (D-466): it goes as soon as nothing has held it for a moment, however short it was up.
      const t = window.setTimeout(() => {
        booting.current = false
        sweep.current = { phase: 'revealing', startedAt: performance.now() }
        setRevealing(true)
        // Entrance animations start now, so they play as the page rebuilds.
        setRevealed(true)
      }, SETTLE_MS)
      return () => window.clearTimeout(t)
    }
    if (!mounted && busy) {
      const t = window.setTimeout(() => {
        sweep.current = { phase: 'covering', startedAt: performance.now() }
        drawn.current = false
        leaving.current = false
        setRevealing(false)
        setMounted(true)
        setRevealed(false)
      }, SHOW_AFTER_MS)
      return () => window.clearTimeout(t)
    }
  }, [mounted, revealing, busy, setRevealed])

  const onFrame = (effect: KitBackdrop) => {
    // Only a drawn backdrop takes over from the cover's background: without WebGL the canvas is see-through.
    if (!drawn.current && cover.current && effect.webgl) {
      drawn.current = true
      cover.current.style.background = 'transparent'
    }
    effect.set({ dim: stepBackdropDim() })
    const s = sweep.current
    const duration = isReducedMotion() ? 1 : SWEEP_MS
    const p = Math.min(1, (performance.now() - s.startedAt) / duration)
    let mode: MaskMode = s.phase
    if (s.phase === 'covering' && p >= 1) mode = 'covered'
    // Sweep slightly past 1 so the jittered last cells clear too.
    effect.setMask(mode, p * 1.05)
    if (s.phase === 'revealing' && p >= 1 && !leaving.current) {
      // Unmount on the next tick, outside the render loop (once).
      leaving.current = true
      window.setTimeout(() => {
        setMounted(false)
        setRevealing(false)
      })
    }
  }

  return (
    <>
      {mounted && (
        <div
          ref={cover}
          className={styles.cover}
          style={{ pointerEvents: revealing ? 'none' : 'auto', background: booting.current ? 'var(--bg)' : 'transparent' }}
          aria-hidden
          data-curtain
        >
          <CurtainCanvas onFrame={onFrame} field={field} />
        </div>
      )}
      <AnimatePresence>
        {mounted && !revealing && (
          <motion.div
            key="status"
            className={styles.status}
            role="status"
            aria-live="polite"
            // Under reduced motion it's there and gone at once: no rise, no fade (`initial` false: it starts where it goes).
            initial={!reduced && { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: { delay: booting.current ? 0.3 : 0.1 } }}
            exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.2 } }}
          >
            <Spinner className={styles.spinner} />
            <span>{status ?? 'ready'}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}


// The copy itself: the kit's backdrop on a transparent canvas, masked cell by cell as the sweep goes.
function CurtainCanvas({ onFrame, field }: { onFrame: (b: KitBackdrop) => void; field: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useKitBackdrop(canvas, { transparent: true, field }, onFrame)
  return <canvas ref={canvas} className={styles.canvas} />
}
