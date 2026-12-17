// The sign-in link's own mail (D-504, functions/src/signInMail.ts).
import { describe, expect, it } from 'vitest'
import { mayResend, readSignInAsk, SIGN_IN_AN_HOUR, SIGN_IN_EMAIL_MAX, SIGN_IN_FROM, SIGN_IN_GAP_MS, SignInError, signInMail } from '../../functions/src/signInMail'
import { EMAIL_MAX } from '../../src/model/limits'

const link = 'https://north-star-db.firebaseapp.com/__/auth/links?link=https%3A%2F%2Fnorth-star.atem-lab.com%2F%3FoobCode%3Dabc&x=1'

describe('the mail', () => {
  it('comes from North Star at atem-lab.com, with the link on its button and written out', () => {
    const m = signInMail('ada@example.com', link, 'en')
    expect(m.from).toBe(SIGN_IN_FROM)
    expect(m.to).toEqual(['ada@example.com'])
    expect(m.subject).toBe('Sign in to North Star')
    expect(m.html.split('href="https://north-star-db.firebaseapp.com/__/auth/links?link=https%3A%2F%2Fnorth-star.atem-lab.com%2F%3FoobCode%3Dabc&amp;x=1"').length).toBe(3)
    expect(m.html).toContain('ada@example.com')
    expect(m.text).toContain(link)
    expect(m.html).toContain('Impressum')
  })
  it('is in German for a German browser, linking to the German pages', () => {
    const m = signInMail('ada@example.com', link, 'de')
    expect(m.subject).toBe('Bei North Star anmelden')
    expect(m.html).toContain('https://atem-lab.com/de/privacy.html')
    expect(m.html).toContain('lang="de"')
  })
  it('writes an address with markup in it as text', () => {
    expect(signInMail('<b>x</b>@example.com', link, 'en').html).not.toContain('<b>x</b>')
  })
})

describe('what is asked', () => {
  const ok = { email: ' ada@example.com ', url: 'https://north-star.atem-lab.com/workspaces', lang: 'de' }
  it('takes an address, a way back to the app and a language', () => {
    expect(readSignInAsk(ok)).toEqual({ email: 'ada@example.com', url: 'https://north-star.atem-lab.com/workspaces', lang: 'de' })
    expect(readSignInAsk({ ...ok, lang: 'fr' }).lang).toBe('en')
    expect(readSignInAsk({ ...ok, url: 'http://localhost:5288/' }).url).toBe('http://localhost:5288/')
  })
  it('refuses a link leading off the app, and an address that is no address', () => {
    for (const url of ['https://evil.example/', 'https://north-star.atem-lab.com.evil.example/', 'javascript:alert(1)', 5]) expect(() => readSignInAsk({ ...ok, url })).toThrow(SignInError)
    for (const email of ['', 'ada', 'a@b', 5, `${'a'.repeat(320)}@example.com`]) expect(() => readSignInAsk({ ...ok, email })).toThrow(SignInError)
  })
  it('caps an address as the app does', () => expect(SIGN_IN_EMAIL_MAX).toBe(EMAIL_MAX))
})

describe('how often', () => {
  const now = 10_000_000
  it('lets the first go, not a second within a minute, and at most five an hour', () => {
    expect(mayResend([], now).ok).toBe(true)
    expect(mayResend([now - SIGN_IN_GAP_MS + 1], now).ok).toBe(false)
    expect(mayResend([now - SIGN_IN_GAP_MS], now).ok).toBe(true)
    const five = Array.from({ length: SIGN_IN_AN_HOUR }, (_, i) => now - 50 * 60 * 1000 + i * 5 * 60 * 1000)
    expect(mayResend(five, now).ok).toBe(false)
  })
  it('forgets sends older than an hour', () => {
    const { ok, kept } = mayResend([now - 61 * 60 * 1000, now - 2 * 60 * 1000], now)
    expect(ok).toBe(true)
    expect(kept).toEqual([now - 2 * 60 * 1000])
  })
})
