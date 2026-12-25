// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { pressReject, REJECT } from '../../functions-browser/src/cookies'

// A cookie box as a site draws it: its words, its two buttons. the test page lays nothing out, so every element is given a size.
function box(html: string) {
  document.body.innerHTML = html
  for (const el of document.querySelectorAll<HTMLElement>('*')) {
    el.getBoundingClientRect = () => ({ width: 100, height: 30, x: 0, y: 0, top: 0, left: 0, right: 100, bottom: 30, toJSON: () => ({}) })
    Object.defineProperty(el, 'innerText', { get: () => el.textContent ?? '', configurable: true })
  }
  const pressed: string[] = []
  for (const b of document.querySelectorAll('button')) b.addEventListener('click', () => pressed.push(b.textContent ?? ''))
  return pressed
}

describe('a cookie box’s reject (D-526)', () => {
  it('presses BBC’s “I do not agree”, never its “I agree” (found in testing, 2026-12-25)', () => {
    const pressed = box(`<div><h2>Let us know you agree to advertising cookies</h2><p>We and our partners use cookies…</p>
      <button>I do not agree</button><button>I agree</button></div>`)
    expect(pressReject(REJECT)).toBe(true)
    expect(pressed).toEqual(['I do not agree'])
  })
  it('presses a plain “Reject all”', () => {
    const pressed = box(`<div><p>This site uses cookies.</p><button>Accept all</button><button>Reject all</button></div>`)
    expect(pressReject(REJECT)).toBe(true)
    expect(pressed).toEqual(['Reject all'])
  })
  it('presses nothing in a box not about cookies, and never an agree', () => {
    const pressed = box(`<div><p>Sign up for our newsletter</p><button>I do not agree</button></div><div><p>Our terms of service</p><button>I agree</button></div>`)
    expect(pressReject(REJECT)).toBe(false)
    expect(pressed).toEqual([])
  })
})
