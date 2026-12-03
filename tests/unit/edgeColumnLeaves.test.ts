// @vitest-environment happy-dom
// A docked column that closes leaves (D-395, src/ui/patterns/EdgeColumn.tsx): the sheet travels back over it, then it is
// gone, however often what holds it draws meanwhile; and while it leaves it no longer hears Escape, so the next Escape
// reaches what's under it (a plane's focus: Escape after closing a card's panel left focus, 2026-12-03). A column
// that never left kept its Escape layer and held the sheet drawn back (the agent's orb stuck mid-screen).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createElement as h, act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { AnimatePresence } from 'motion/react'
import { EdgeColumn } from '../../src/ui/patterns/EdgeColumn'
import { DUR } from '../../src/ui/foundation/motionTokens'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root
let host: HTMLElement
const closed: string[] = []
const under: string[] = []
// What the canvas does: a listener on the window that hears Escape once no layer took it.
const canvas = (e: KeyboardEvent) => e.key === 'Escape' && !e.defaultPrevented && under.push('unfocus')

function draw(open: boolean, tick: number) {
  act(() =>
    root.render(
      h('div', { 'data-tick': tick }, h(AnimatePresence, null, open && h(EdgeColumn, { key: 'col', label: 'panel', portal: false, onClose: () => closed.push('col') }, h('p', null, `tick ${tick}`)))),
    ),
  )
}
const esc = () => act(() => void document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })))
const column = () => host.querySelector('[role=dialog]')

beforeEach(() => {
  vi.useFakeTimers()
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  window.addEventListener('keydown', canvas)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  window.removeEventListener('keydown', canvas)
  vi.useRealTimers()
  closed.length = 0
  under.length = 0
})

describe('a docked column leaving', () => {
  it('is gone once the sheet is back, though what holds it draws every 100 ms meanwhile', () => {
    draw(true, 0)
    expect(column()).not.toBeNull()
    draw(false, 1)
    expect(column()?.hasAttribute('data-leaving')).toBe(true)
    // Its holder keeps drawing (a card's panel under a glide, the workspace's live data): each draw used to start the
    // leaving's clock again.
    for (let t = 2; t < 2 + Math.ceil((DUR.slow * 2) / 100); t++) {
      draw(false, t)
      act(() => void vi.advanceTimersByTime(100))
    }
    expect(column()).toBeNull()
  })

  it('hears Escape while open, and no longer while it leaves: the next one reaches the canvas', () => {
    draw(true, 0)
    esc()
    expect(closed).toEqual(['col'])
    expect(under).toEqual([])
    draw(false, 1)
    esc()
    expect(closed).toEqual(['col'])
    expect(under).toEqual(['unfocus'])
  })
})
