// Colour theme (D-069): dark by default, light on request, or following the system. Saved per browser.
// Sets `data-theme` on <html> (tokens.css switches on it) and gives WebGL code the matching palette. Nothing happens when
// imported: `startTheme()` (boot, src/app/boot.ts) applies it and follows the OS.
import { create } from 'zustand'
import { accents, palettes, type Palette, type Theme } from '../styles/tokens'
import { keepLocal, readLocal } from './local'
import { LIGHT_QUERY, PREF, PREF_DEFAULT, themeOf } from './prefs'

export type ThemePref = Theme | 'system'

const KEY = PREF.theme
// Asked only once the store is read, never when imported.
const systemLight = () => typeof matchMedia === 'function' && matchMedia(LIGHT_QUERY).matches

function load(): ThemePref {
  const v = readLocal(KEY)
  return v === 'light' || v === 'system' ? v : PREF_DEFAULT.theme
}

const resolve = (pref: ThemePref): Theme => themeOf(pref, pref === 'system' && systemLight())

function apply(theme: Theme) {
  const root = document.documentElement
  root.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', palettes[theme].bg)
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme)
}

type ThemeState = {
  pref: ThemePref
  theme: Theme
  setPref: (pref: ThemePref) => void
}

const initial = load()

export const useTheme = create<ThemeState>((set) => ({
  pref: initial,
  theme: resolve(initial),
  setPref: (pref) => {
    keepLocal(KEY, pref)
    set({ pref, theme: resolve(pref) })
  },
}))

let started = false
export function startTheme() {
  if (started) return
  started = true
  // Read anew now: boot has moved an older version's key to this name (state/local.ts' moveOldKeys), and `system` has
  // the browser at last.
  const pref = load()
  useTheme.setState({ pref, theme: resolve(pref) })
  apply(useTheme.getState().theme)
  useTheme.subscribe((s, prev) => {
    if (s.theme !== prev.theme) apply(s.theme)
  })
  if (typeof matchMedia !== 'function') return
  matchMedia(LIGHT_QUERY).addEventListener('change', () => {
    const { pref, theme } = useTheme.getState()
    const next = resolve(pref)
    if (next !== theme) useTheme.setState({ theme: next })
  })
}

// WebGL's colours in the theme shown (D-321); the DOM's come from tokens.css.
export function usePalette(): Palette {
  return palettes[useTheme((s) => s.theme)]
}

const ACCENT_KEYS = ['magenta', 'cyan', 'yellow', 'blue', 'green'] as const

// A presence colour (always a dark-theme accent) in the current theme's shade; other colours pass through.
export function themeAccent(hex: string, theme: Theme = useTheme.getState().theme): string {
  const i = accents.indexOf(hex as (typeof accents)[number])
  return i < 0 ? hex : palettes[theme][ACCENT_KEYS[i]]
}

export function useThemeAccent() {
  const theme = useTheme((s) => s.theme)
  return (hex: string) => themeAccent(hex, theme)
}
