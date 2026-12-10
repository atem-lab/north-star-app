// @vitest-environment happy-dom
// Errors never leave a blank page (B1 of the refactor, app/Crash.tsx): the backdrop failing takes only itself away,
// the curtain failing lets the page show, the shell failing shows the crash page; and the crash page's way back is a
// move in the app, not a new page load, while the app is sound.
import { act, createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const broken = vi.hoisted(() => ({ backdrop: false, curtain: false, landing: false }))
vi.mock('../../src/backdrop/Backdrop', () => ({
  Backdrop: () => {
    if (broken.backdrop) throw new Error('no backdrop')
    return null
  },
}))
vi.mock('../../src/ui/patterns/Curtain', async () => {
  const { useCurtain } = await import('../../src/state/curtain')
  return {
    Curtain: () => {
      if (broken.curtain) throw new Error('no curtain')
      useCurtain.getState().setRevealed(true)
      return null
    },
  }
})
vi.mock('../../src/views/landing/Landing', () => ({
  Landing: () => {
    if (broken.landing) throw new Error('no landing')
    return h('main', null, 'the landing')
  },
}))
// The fonts are ready at once here.
Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() }, configurable: true })

const { App } = await import('../../src/app/App')
const { useCurtain } = await import('../../src/state/curtain')

async function draw() {
  useCurtain.setState({ holds: {}, revealed: false })
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  const quiet = console.error
  console.error = () => {}
  await act(async () => root.render(h(App)))
  await act(async () => {})
  console.error = quiet
  return { host, root }
}

describe('errors never leave a blank page', () => {
  it('the backdrop failing: the page stays', async () => {
    Object.assign(broken, { backdrop: true, curtain: false, landing: false })
    const { host, root } = await draw()
    expect(host.textContent).toContain('the landing')
    root.unmount()
  })

  it('the curtain failing: the page shows', async () => {
    Object.assign(broken, { backdrop: false, curtain: true, landing: false })
    const { host, root } = await draw()
    expect(host.textContent).toContain('the landing')
    expect(useCurtain.getState().revealed).toBe(true)
    root.unmount()
  })

  it('a page failing: the crash page, with a way back that moves in the app', async () => {
    Object.assign(broken, { backdrop: false, curtain: false, landing: true })
    const assign = vi.fn()
    const real = window.location
    Object.defineProperty(window, 'location', { configurable: true, value: { ...real, assign, reload: vi.fn() } })
    const { host, root } = await draw()
    expect(host.textContent).toContain('Something went wrong drawing this page.')
    const back = [...host.querySelectorAll('button')].find((b) => b.textContent?.includes('back to workspaces'))!
    await act(async () => back.click())
    expect(assign).not.toHaveBeenCalled()
    Object.defineProperty(window, 'location', { configurable: true, value: real })
    root.unmount()
  })
})
