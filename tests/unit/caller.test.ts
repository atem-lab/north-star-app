// Who is calling (D-537, functions/src/caller.ts).
import { describe, expect, it } from 'vitest'
import { addressOf, callerKey, inboxOf, lineOf, mayAsk } from '../../functions/src/caller'

describe('the caller', () => {
  it('is the last address in the header, never one the caller wrote', () => {
    expect(addressOf({ headers: { 'x-forwarded-for': '1.1.1.1, 2.2.2.2,203.0.113.9' }, ip: '1.1.1.1' })).toBe('203.0.113.9')
    expect(addressOf({ headers: {}, ip: '203.0.113.9' })).toBe('203.0.113.9')
  })
  it('is one line, whatever IPv6 address of it they take', () => {
    expect(lineOf('2001:db8:1:2:aaaa::1')).toBe(lineOf('2001:0db8:0001:0002::ffff'))
    expect(lineOf('2001:db8::1')).toBe('2001:db8:0:0')
    expect(lineOf('2001:db8:1:3::1')).not.toBe(lineOf('2001:db8:1:2::1'))
    expect(lineOf('::ffff:203.0.113.9')).toBe('203.0.113.9')
  })
  it('is kept as a keyed hash', () => {
    const key = callerKey({ headers: { 'x-forwarded-for': '203.0.113.9' } }, 's')
    expect(key).toMatch(/^[0-9a-f]{32}$/)
    expect(callerKey({ headers: { 'x-forwarded-for': '203.0.113.9' } }, 'other')).not.toBe(key)
  })
})

describe('how much one may ask', () => {
  const H = 3_600_000
  const now = 100 * H
  const most = { hour: 2, day: 3 }
  it('counts the hour and the day, and forgets older ones', () => {
    expect(mayAsk([], now, most).ok).toBe(true)
    expect(mayAsk([now - 1, now - 2], now, most).ok).toBe(false)
    expect(mayAsk([now - 2 * H, now - 3 * H, now - 4 * H], now, most).ok).toBe(false)
    expect(mayAsk([now - 25 * H, now - 2 * H], now, most)).toEqual({ ok: true, kept: [now - 2 * H] })
  })
  it('counts sam+x@ as sam@', () => expect(inboxOf(' Sam+news@Example.com ')).toBe('sam@example.com'))
})
