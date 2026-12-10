// The settings this browser keeps for the whole page (D-063, D-069, D-417): their keys and defaults in one place, for
// both of their readers. Before the first paint, a script in each page (index.html, demo.html, gallery.html: vite.config.ts
// writes `firstPaintScript()` where the page says `<!-- first-paint -->`) puts the theme, the interface's size and motion
// on <html>; then the stores take over (theme.ts, display.ts, motion.ts), reading the same keys.
// Imported by vite.config.ts too, so nothing here may touch the browser when imported; `paintFirst` is copied into the
// page as its text, so it uses nothing from outside itself but its argument and the browser.
import { UI_SIZE } from '../ui/foundation/feel'
import { palettes, type Theme } from '../styles/tokens'

export const PREF = {
  theme: 'north-star.theme',
  size: 'north-star.ui-size',
  motion: 'north-star.motion',
  background: 'north-star.background',
} as const

// Dark, full motion, the background on, at 100 %, whatever the OS says: the OS counts only once someone picks `system`.
export const PREF_DEFAULT = { theme: 'dark', motion: 'full', background: 'on', size: UI_SIZE.normal } as const

export const LIGHT_QUERY = '(prefers-color-scheme: light)'
export const REDUCE_QUERY = '(prefers-reduced-motion: reduce)'

export type FirstPaint = {
  key: typeof PREF
  size: typeof UI_SIZE
  bg: Record<Theme, string>
  light: string
  reduce: string
}

export const FIRST_PAINT: FirstPaint = {
  key: PREF,
  size: UI_SIZE,
  bg: { dark: palettes.dark.bg, light: palettes.light.bg },
  light: LIGHT_QUERY,
  reduce: REDUCE_QUERY,
}

// What the stores decide from the same values, so the page never changes between the script and them.
export const themeOf = (pref: string | null, systemLight: boolean): Theme =>
  pref === 'light' || (pref === 'system' && systemLight) ? 'light' : 'dark'
export const reducedOf = (pref: string | null, systemReduced: boolean): boolean =>
  pref === 'reduced' || (pref === 'system' && systemReduced)

// Before the first paint: what the stores will apply, so nothing flashes or jumps. Storage refused: the defaults.
// Written without helpers on purpose (see the top): it runs as the page's own script.
function paintFirst(p: FirstPaint): void {
  const root = document.documentElement
  try {
    let t = localStorage.getItem(p.key.theme) // kit-ok: page text before any module, no local.ts here
    if (t === 'system') t = matchMedia(p.light).matches ? 'light' : 'dark'
    const theme = t === 'light' ? 'light' : 'dark'
    root.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', p.bg[theme])
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme)
    const s = Number(localStorage.getItem(p.key.size)) // kit-ok: page text before any module, no local.ts here
    if (s >= p.size.min && s <= p.size.max && s !== p.size.normal) root.style.setProperty('--ui-page', String(s / 100))
    const m = localStorage.getItem(p.key.motion) // kit-ok: page text before any module, no local.ts here
    root.dataset.motion = m === 'reduced' || (m === 'system' && matchMedia(p.reduce).matches) ? 'reduced' : 'full'
  } catch {
    root.dataset.motion = 'full'
  }
}

// The script a page gets in place of `<!-- first-paint -->` (vite.config.ts).
export const firstPaintScript = () => `<script>(${paintFirst.toString()})(${JSON.stringify(FIRST_PAINT)})</script>`
