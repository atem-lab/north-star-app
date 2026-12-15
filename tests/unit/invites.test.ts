// The server keeps invites' name and count (REFACTOR-PLAN D12) and takes old addresses off the workspace (D13).
import { describe, expect, it } from 'vitest'
import { holdsAddresses, inviteChange } from '../../functions/src/invites'

describe('inviteChange', () => {
  it('says nothing when neither the name nor the count changed', () => {
    expect(inviteChange({ name: 'A', memberIds: ['x'] }, { name: 'A', memberIds: ['y'] })).toBeNull()
  })
  it('follows a rename', () => {
    expect(inviteChange({ name: 'A', memberIds: ['x'] }, { name: 'B', memberIds: ['x'] })).toEqual({ name: 'B', memberCount: 1 })
  })
  it('follows someone joining or leaving', () => {
    expect(inviteChange({ name: 'A', memberIds: ['x'] }, { name: 'A', memberIds: ['x', 'y'] })).toEqual({ name: 'A', memberCount: 2 })
  })
  it('cuts a long name as the rules take it', () => {
    expect(inviteChange(undefined, { name: 'n'.repeat(300), memberIds: [] })?.name).toHaveLength(200)
  })
  it('says nothing for a deleted workspace', () => {
    expect(inviteChange({ name: 'A' }, undefined)).toBeNull()
  })
})

describe('holdsAddresses', () => {
  it('finds the old list, even empty', () => {
    expect(holdsAddresses({ invitedEmails: [] })).toBe(true)
    expect(holdsAddresses({ name: 'A' })).toBe(false)
  })
})
