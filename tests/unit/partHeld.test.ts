// @vitest-environment happy-dom
// A part held as the app's pages and PartView both hold it (state/curtain.ts `usePartHeld`, B4 of the
// refactor): while a curtain part comes the curtain holds under its key with its line, once here it lets go; a failed
// part that `throws` goes to the boundary.
import { Component, act, createElement as h, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'
import { part, type Shows } from '../../src/state/part'
import { useCurtain, usePartHeld } from '../../src/state/curtain'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const curtain: Shows = { waits: { as: 'curtain', key: 'page-x', says: 'opening x' }, fails: 'throws' }

function Shown({ of }: { of: ReturnType<typeof part<string>> }) {
  const { here } = usePartHeld(of)
  return h('p', null, here ?? 'waiting')
}
class Boundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown }
  static getDerivedStateFromError(error: unknown) {
    return { error }
  }
  render() {
    return this.state.error ? h('p', null, 'caught') : this.props.children
  }
}

describe('usePartHeld', () => {
  it('holds the curtain with the part’s key and line until it is here', async () => {
    let give: (m: string) => void = () => {}
    const p = part('x', 'opened', () => new Promise<string>((r) => (give = r)), curtain)
    const host = document.createElement('div')
    const root = createRoot(host)
    await act(async () => root.render(h(Shown, { of: p })))
    expect(useCurtain.getState().holds).toMatchObject({ 'page-x': 'opening x' })
    await act(async () => give('here'))
    expect(host.textContent).toBe('here')
    expect(useCurtain.getState().holds['page-x']).toBeUndefined()
    root.unmount()
  })

  it('a failed part that throws goes to the boundary, and lets the curtain go', async () => {
    const p = part('y', 'opened', () => Promise.reject(new Error('boom')), { ...curtain, waits: { as: 'curtain', key: 'page-y', says: 'opening y' } })
    const host = document.createElement('div')
    const root = createRoot(host)
    const quiet = console.error
    console.error = () => {}
    await act(async () => root.render(h(Boundary, null, h(Shown, { of: p }))))
    console.error = quiet
    expect(host.textContent).toBe('caught')
    expect(useCurtain.getState().holds['page-y']).toBeUndefined()
    root.unmount()
  })
})
