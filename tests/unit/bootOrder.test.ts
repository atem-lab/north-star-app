// @vitest-environment happy-dom
// Nothing starts when imported (A3 of the refactor): the settings' stores touch neither the page nor matchMedia until
// boot starts them (src/app/boot.ts, in main.tsx), so what starts, and in what order, is written in one place.
import { describe, expect, it, vi } from 'vitest'

describe('importing the settings', () => {
  it('changes nothing on the page and asks nothing of the browser', async () => {
    const root = document.documentElement
    root.removeAttribute('data-theme')
    root.removeAttribute('data-motion')
    const asked = vi.fn((q: string) => ({ matches: false, media: q, addEventListener: () => {}, removeEventListener: () => {} }))
    ;(globalThis as { matchMedia: unknown }).matchMedia = asked
    window.matchMedia = asked as unknown as typeof window.matchMedia
    localStorage.setItem('north-star.ui-size', '120')

    await import('../../src/state/theme')
    await import('../../src/state/display')
    await import('../../src/state/motion')

    expect(root.dataset.theme).toBeUndefined()
    expect(root.dataset.motion).toBeUndefined()
    expect(root.style.getPropertyValue('--ui-page')).toBe('')
    expect(asked).not.toHaveBeenCalled()

    const { startPrefs } = await import('../../src/state/startPrefs')
    startPrefs()
    expect(root.dataset.theme).toBe('dark')
    expect(root.dataset.motion).toBe('full')
    expect(root.style.getPropertyValue('--ui-page')).toBe('1.2')
    localStorage.clear()
  })
})
