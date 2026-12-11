// A path the app doesn't know keeps only what the address may say on any page (the refactor's C3).
import { describe, expect, it } from 'vitest'
import { keptAnywhere } from '../../src/app/paths'

describe('keptAnywhere', () => {
  it('keeps release and agentServer, lets a workspace’s own go', () => {
    expect(keptAnywhere('?focus=p1&agentServer=1&canvas=c2&release=sample')).toBe('?agentServer=1&release=sample')
    expect(keptAnywhere('?focus=p1')).toBe('')
    expect(keptAnywhere('')).toBe('')
  })
})
