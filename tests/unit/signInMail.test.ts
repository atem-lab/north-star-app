// The sign-in link's own mail (D-504, functions/src/signInMail.ts).
import { describe, expect, it } from 'vitest'
import { codeLink, mayResend, ownLink, readSignInAsk, SIGN_IN_AN_HOUR, SIGN_IN_EMAIL_MAX, SIGN_IN_FROM, SIGN_IN_GAP_MS, SignInError, signInMail } from '../../functions/src/signInMail'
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
    expect(readSignInAsk(ok)).toEqual({ email: 'ada@example.com', url: 'https://north-star.atem-lab.com/workspaces', lang: 'de', own: false })
    expect(readSignInAsk({ ...ok, own: true }).own).toBe(true)
    expect(readSignInAsk({ ...ok, lang: 'fr' }).lang).toBe('en')
    expect(readSignInAsk({ ...ok, url: 'http://localhost:5288/' }, true).url).toBe('http://localhost:5288/')
    expect(() => readSignInAsk({ ...ok, url: 'http://localhost:5288/' })).toThrow(SignInError)
  })
  it('refuses a link leading off the app, and an address that is no address', () => {
    for (const url of ['https://evil.example/', 'https://north-star.atem-lab.com.evil.example/', 'javascript:alert(1)', 5]) expect(() => readSignInAsk({ ...ok, url })).toThrow(SignInError)
    for (const email of ['', 'ada', 'a@b', 5, `${'a'.repeat(320)}@example.com`]) expect(() => readSignInAsk({ ...ok, email })).toThrow(SignInError)
  })
  it('keeps the app’s own pages and ids, and no words a stranger wrote', () => {
    const to = (path: string) => readSignInAsk({ ...ok, url: `https://north-star.atem-lab.com${path}` }).url.replace('https://north-star.atem-lab.com', '')
    expect(to('/')).toBe('/')
    expect(to('/workspaces/i60928wsA1B2C3?canvas=c1&focus=p-lunch&page=docs&doc=d1')).toBe('/workspaces/i60928wsA1B2C3?canvas=c1&focus=p-lunch&page=docs&doc=d1')
    expect(to('/YOUR-ACCOUNT-IS-LOCKED.Call-+1-555')).toBe('/workspaces')
    expect(to('/workspaces?focus=call%20us%20now&hello=1&signin=x#words')).toBe('/workspaces')
  })
  it('takes a plain address only', () => {
    for (const email of ['a1<victim@example.com>', 'Locked,call<v@example.com>', '"x"@example.com', 'a,b@example.com', 'vic\u200btim@example.com', '\u212Aelly@example.com']) expect(() => readSignInAsk({ ...ok, email })).toThrow(SignInError)
    for (const email of ["o'neil+x@mail.example.co.uk", 'a_b-c.d@example.museum']) expect(readSignInAsk({ ...ok, email }).email).toBe(email)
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

describe('the link with our own code', () => {
  it('keeps the way back and adds the code alone', () => {
    const u = new URL(codeLink('ns_abc', 'https://north-star.atem-lab.com/workspaces?focus=p1'))
    expect(Object.fromEntries(u.searchParams)).toEqual({ focus: 'p1', signin: 'ns_abc' })
  })
})

describe('the link on our own address', () => {
  const inner = 'https://north-star-db.firebaseapp.com/__/auth/action?apiKey=AIzaX&mode=signIn&oobCode=CODE1&continueUrl=https://north-star.atem-lab.com/workspaces&lang=en'
  const firebase = `https://north-star-db.firebaseapp.com/__/auth/links?link=${encodeURIComponent(inner)}`
  it('leads straight to the way back with the code alone', () => {
    const u = new URL(ownLink(firebase, 'https://north-star.atem-lab.com/workspaces?focus=p1'))
    expect(u.origin + u.pathname).toBe('https://north-star.atem-lab.com/workspaces')
    expect(Object.fromEntries(u.searchParams)).toEqual({ focus: 'p1', signin: 'CODE1' })
  })
  it('reads the action link itself too', () => {
    expect(new URL(ownLink(inner, 'https://north-star.atem-lab.com/')).searchParams.get('signin')).toBe('CODE1')
  })
  it('leaves anything else as it was', () => {
    for (const l of ['not a url', 'https://north-star-db.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=x&apiKey=k']) expect(ownLink(l, 'https://north-star.atem-lab.com/')).toBe(l)
  })
})
