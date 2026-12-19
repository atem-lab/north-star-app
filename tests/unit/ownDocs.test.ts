// A viewer's lock (D-098) holds the workspace, never a document of their own; any other lock holds both (D-519).
import { afterEach, expect, it } from 'vitest'
import { setReadOnly, useHistory, writable } from '../../src/data/history'

afterEach(() => ['viewer', 'loading'].forEach((k) => setReadOnly(null, k)))

it("lets a viewer's own document through and nothing else", () => {
  setReadOnly('you only view it', 'viewer')
  expect(writable()).toBe(false)
  expect(useHistory.getState().notice?.text).toBe('you only view it')
  expect(writable(true)).toBe(true)
})
it('holds it while the workspace is not whole', () => {
  setReadOnly('you only view it', 'viewer')
  setReadOnly('still coming', 'loading')
  expect(writable(true)).toBe(false)
})
