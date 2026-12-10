// @vitest-environment happy-dom
// A failure nobody waits for (state/loads.ts `noted`) is written down as what it is, a noted failure, never as a write:
// it may be a listener's, a read's or a call's (B7 of the refactor), and measure:loads counts writes apart.
import { describe, expect, it, vi } from 'vitest'
import { noted, type Load } from '../../src/state/loads'

describe('noted', () => {
  it('writes its line as a noted failure, not a write', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    noted("listening to the agent's run")(new Error('refused'))
    const loads = (window as unknown as { __loads: Load[] }).__loads
    const line = loads.at(-1)!
    expect(line).toMatchObject({ kind: 'noted', name: "listening to the agent's run", failed: true })
    expect(warn).toHaveBeenCalledOnce()
    warn.mockRestore()
  })
})
