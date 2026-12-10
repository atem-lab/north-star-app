// @vitest-environment happy-dom
// The workspace's code fetched ahead once the page shows (app/chunks.ts, B6 of the refactor): what asks for it can let
// go before the page shows (signed out, the shell gone), and then nothing is fetched and nothing keeps listening.
import { beforeEach, describe, expect, it, vi } from 'vitest'

const ahead = vi.fn()
vi.mock('../../src/app/app.parts', () => ({ workspacePage: { ahead }, workspacesPage: { ahead: vi.fn() } }))
vi.mock('../../src/state/part', () => ({ whenIdle: (go: () => void) => go() }))

const { fetchWorkspaceAhead } = await import('../../src/app/chunks')
const { useCurtain } = await import('../../src/state/curtain')

beforeEach(() => {
  ahead.mockClear()
  useCurtain.setState({ revealed: false })
})

describe('fetchWorkspaceAhead', () => {
  it('waits for the page to show, then fetches once', () => {
    fetchWorkspaceAhead()
    expect(ahead).not.toHaveBeenCalled()
    useCurtain.setState({ revealed: true })
    useCurtain.setState({ revealed: false })
    useCurtain.setState({ revealed: true })
    expect(ahead).toHaveBeenCalledOnce()
  })

  it('let go before the page shows: nothing fetched, nothing listening', () => {
    const off = fetchWorkspaceAhead()
    expect(typeof off).toBe('function')
    off()
    useCurtain.setState({ revealed: true })
    expect(ahead).not.toHaveBeenCalled()
  })
})
