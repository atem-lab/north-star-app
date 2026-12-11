// Motion preference: full motion (default, D-063), reduced, or follow the OS.
// Saved per browser. Everything that animates reads `reduced` from here, never the media query directly. Nothing happens
// when imported: `startMotion()` (boot, src/app/boot.ts) sets `data-motion` and follows the OS.
import { create } from 'zustand'
import { keepLocal, readLocal } from './local'
import { PREF, PREF_DEFAULT, REDUCE_QUERY, reducedOf } from './prefs'

export type MotionPref = 'system' | 'full' | 'reduced'

const KEY = PREF.motion

function load(): MotionPref {
  const v = readLocal(KEY)
  if (v === 'system' || v === 'full' || v === 'reduced') return v
  // Full unless you choose otherwise: the OS setting only counts once you pick `system`.
  return PREF_DEFAULT.motion
}

const resolve = (pref: MotionPref, systemReduced: boolean) => reducedOf(pref, systemReduced)

type MotionState = {
  pref: MotionPref
  systemReduced: boolean
  reduced: boolean
  setPref: (pref: MotionPref) => void
}

const initial = load()

// What the OS says is asked when boot starts motion, never when imported: until then, as if it says nothing.
export const useMotion = create<MotionState>((set, get) => ({
  pref: initial,
  systemReduced: false,
  reduced: resolve(initial, false),
  setPref: (pref) => {
    keepLocal(KEY, pref)
    set({ pref, reduced: resolve(pref, get().systemReduced) })
  },
}))

export const isReducedMotion = () => useMotion.getState().reduced

// CSS hook: html[data-motion='reduced'] switches off CSS transitions (global.css).
const reflect = (reduced: boolean) => (document.documentElement.dataset.motion = reduced ? 'reduced' : 'full')

let started = false
export function startMotion() {
  if (started) return
  started = true
  const media = typeof matchMedia === 'function' ? matchMedia(REDUCE_QUERY) : null
  const os = () => useMotion.setState((s) => ({ systemReduced: !!media?.matches, reduced: resolve(s.pref, !!media?.matches) }))
  // Read anew now: boot has moved an older version's key to this name (state/local.ts' moveOldKeys).
  useMotion.setState({ pref: load() })
  os()
  media?.addEventListener('change', os)
  reflect(useMotion.getState().reduced)
  useMotion.subscribe((s) => reflect(s.reduced))
}
