// @vitest-environment happy-dom
// Offline is not a new version (B2 of the refactor, state/reload.ts and app/Crash.tsx): code that can't be fetched while
// the browser is offline spends no reload and says so, with a way to try again in place; online, it reloads once onto
// the new version as before.
import { act, createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isOffline, reloadOnce } from '../../src/state/reload'
import { Crash } from '../../src/app/Crash'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const chunk = () => new TypeError('Failed to fetch dynamically imported module: /assets/x.js')
const online = (on: boolean) => Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => on })
const reload = vi.fn()
const real = window.location
Object.defineProperty(window, 'location', { configurable: true, value: { ...real, reload } })

afterEach(() => {
  reload.mockClear()
  sessionStorage.clear()
  online(true)
})

describe('code that cannot be fetched', () => {
  it('offline: no reload, an offline failure', () => {
    online(false)
    let thrown: unknown
    try {
      reloadOnce(chunk())
    } catch (e) {
      thrown = e
    }
    expect(reload).not.toHaveBeenCalled()
    expect(isOffline(thrown)).toBe(true)
  })

  it('online: one reload, as for a new version', () => {
    online(true)
    expect(() => reloadOnce(chunk())).toThrow()
    expect(reload).toHaveBeenCalledOnce()
  })

  it('the crash page says offline and tries again in place', async () => {
    online(false)
    let fail = true
    function Page() {
      if (fail) reloadOnce(chunk())
      return h('p', null, 'the page')
    }
    const host = document.createElement('div')
    const root = createRoot(host)
    const quiet = console.error
    console.error = () => {}
    await act(async () => root.render(h(MemoryRouter, null, h(Crash, { at: '/' }, h(Page)))))
    console.error = quiet
    expect(host.textContent).toContain('offline')
    fail = false
    online(true)
    const again = [...host.querySelectorAll('button')].find((b) => b.textContent === 'try again')!
    await act(async () => again.click())
    expect(host.textContent).toBe('the page')
    expect(reload).not.toHaveBeenCalled()
    root.unmount()
  })
})
