// @vitest-environment happy-dom
// The settings before the first paint (src/state/prefs.ts, A1 of the refactor): the script each page gets runs on its own
// (no imports), applies the stored theme, interface size and motion as the stores will, and every page and store reads
// the same keys.
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { FIRST_PAINT, firstPaintScript, LIGHT_QUERY, PREF, REDUCE_QUERY, reducedOf, themeOf } from '../../src/state/prefs'

const root = document.documentElement

// The OS as the test says; the page's script asks `matchMedia` itself.
function os({ light = false, reduce = false }) {
  ;(globalThis as { matchMedia: unknown }).matchMedia = (q: string) => ({ matches: (q === LIGHT_QUERY && light) || (q === REDUCE_QUERY && reduce) })
}

// The script as the page gets it, run as the page runs it: its text alone.
function paint(stored: Record<string, string>, system: { light?: boolean; reduce?: boolean } = {}) {
  localStorage.clear()
  for (const [k, v] of Object.entries(stored)) localStorage.setItem(k, v)
  os(system)
  const text = firstPaintScript().replace(/^<script>/, '').replace(/<\/script>$/, '')
  new Function(text)()
  return { theme: root.dataset.theme ?? 'dark', motion: root.dataset.motion, size: root.style.getPropertyValue('--ui-page'), meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') }
}

afterEach(() => {
  delete root.dataset.theme
  delete root.dataset.motion
  root.style.removeProperty('--ui-page')
  localStorage.clear()
})

describe('before the first paint', () => {
  it('nothing stored: dark, full motion, 100 %, whatever the OS says', () => {
    const meta = document.createElement('meta')
    meta.name = 'theme-color'
    document.head.appendChild(meta)
    expect(paint({}, { light: true, reduce: true })).toEqual({ theme: 'dark', motion: 'full', size: '', meta: FIRST_PAINT.bg.dark })
    meta.remove()
  })

  it('a stored light theme, a size and reduced motion', () => {
    expect(paint({ [PREF.theme]: 'light', [PREF.size]: '120', [PREF.motion]: 'reduced' })).toMatchObject({ theme: 'light', motion: 'reduced', size: '1.2' })
  })

  it('`system` follows the OS for theme and motion', () => {
    expect(paint({ [PREF.theme]: 'system', [PREF.motion]: 'system' }, { light: true, reduce: true })).toMatchObject({ theme: 'light', motion: 'reduced' })
    expect(paint({ [PREF.theme]: 'system', [PREF.motion]: 'system' })).toMatchObject({ theme: 'dark', motion: 'full' })
  })

  it('a size out of range or 100 leaves --ui-page alone', () => {
    for (const s of ['300', '10', '100', 'big']) expect(paint({ [PREF.size]: s }).size).toBe('')
  })

  it('storage refused: the defaults, no error', () => {
    const real = Object.getOwnPropertyDescriptor(window, 'localStorage')!
    Object.defineProperty(window, 'localStorage', { configurable: true, get: () => { throw new Error('refused') } })
    try {
      const text = firstPaintScript().replace(/^<script>/, '').replace(/<\/script>$/, '')
      expect(() => new Function(text)()).not.toThrow()
      expect(root.dataset.motion).toBe('full')
      expect(root.dataset.theme).not.toBe('light')
    } finally {
      Object.defineProperty(window, 'localStorage', real)
    }
  })

  it('decides as the stores do, for every stored value and OS', () => {
    for (const t of [null, 'dark', 'light', 'system', 'junk'])
      for (const m of [null, 'full', 'reduced', 'system', 'junk'])
        for (const light of [false, true])
          for (const reduce of [false, true]) {
            const got = paint({ ...(t && { [PREF.theme]: t }), ...(m && { [PREF.motion]: m }) }, { light, reduce })
            expect(got.theme).toBe(themeOf(t, light))
            expect(got.motion).toBe(reducedOf(m, reduce) ? 'reduced' : 'full')
          }
  })
})

describe('the pages', () => {
  const read = (f: string) => readFileSync(f, 'utf8')

  it('each asks for the script once, and none spells a setting key by hand in its own first-paint code', () => {
    for (const f of ['index.html', 'demo.html', 'gallery.html']) {
      const html = read(f)
      expect(html.split('<!-- first-paint -->').length - 1, f).toBe(1)
      expect(html, f).not.toContain(PREF.size)
      expect(html, f).not.toContain('prefers-color-scheme')
    }
    expect(read('index.html')).not.toContain(PREF.theme)
  })

  it('the demo and the gallery seed their storage with the keys the stores read', () => {
    for (const f of ['demo.html', 'gallery.html']) expect(read(f), f).toContain(`['${PREF.theme}', '${PREF.motion}']`)
  })
})
