// Every scene a lesson or what's new asks for is one the player plays (Demo.tsx's BUILT): one left out plays `plane-drag`
// in its place and nothing says so (`card-type-abilities` did, D-499 phase 4).
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const read = (f: string) => readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8')
const quoted = (s: string) => [...s.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1])

it('plays every scene the lessons and the releases name', () => {
  const built = new Set([...read('onboarding/Demo.tsx').matchAll(/BUILT(?: = \[|\.push\()([^\])]*)/g)].flatMap((m) => quoted(m[1])))
  const asked = ['onboarding/lessons.ts', 'onboarding/releases.ts'].flatMap((f) => [...read(f).matchAll(/\bscene: '([a-z0-9-]+)'/g)].map((m) => m[1]))
  expect(asked.length).toBeGreaterThan(50)
  expect([...new Set(asked)].filter((s) => !built.has(s))).toEqual([])
})
