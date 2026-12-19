// Small words every layer writes the same way (D-361): pure, for the views, the ops and the agent alike.

// `1 card`, `3 cards`, `0 cards`; `many` for a word that doesn't take an s (`person`, `people`).
// A word with its article: `an idea`, `a feature`.
export const a = (word: string) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

// `person` / `people`, counted.
export const people = (n: number) => plural(n, 'person', 'people')

// The first word of a name, for a short greeting or a tag (`Ada` from `Ada Lovelace`, `ada` from `ada@x.com`).
export const firstName = (name: string) => name.trim().split(/[\s@]+/)[0] ?? ''

// A name's first letters, for a glyph: two words' first ones (`One-tap order` → `OT`), else its first two.
export function nameLetters(name: string) {
  const words = (leadingNumber(name)?.rest || name).replace(/[^\p{L}\p{N}\s-]/gu, ' ').trim().split(/[\s-]+/).filter(Boolean)
  return (words.length > 1 ? words.slice(0, 2).map((w) => [...w][0]).join('') : [...(words[0] ?? '?')].slice(0, 2).join('')).toUpperCase()
}

// A length of time as a player says it: `0:07`, `4:05`, `1:02:30`.
export function clock(seconds: number) {
  const s = Math.max(0, Math.round(seconds))
  const two = (n: number) => String(n).padStart(2, '0')
  const [h, m] = [Math.floor(s / 3600), Math.floor(s / 60) % 60]
  return `${h ? `${h}:${two(m)}` : m}:${two(s % 60)}`
}

// An invite code as it's shown and copied: `ABCD-EFGH` (D-062).
export const codeText = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`

// `a, b and c`.
export const inWords = (words: readonly string[]) => (words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`)

// Text on one line: every run of spaces and line ends one space, none at the ends.
export const flat = (s: string) => s.replace(/\s+/g, ' ').trim()
// Text no longer than `n`, ending in `…` when it was (D-361's round 2: written about twenty times).
export const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)
// What's kept of text that came from outside (a model's answer, a saved chat): one line, at most `n`; nothing if it
// isn't text.
export const kept = (s: unknown, n: number) => (typeof s === 'string' ? flat(s).slice(0, n) : '')
// A name as typed by a person or a model, to compare: no quotes round it, one line, lower case.
export const norm = (s: string) => s.trim().replace(/^["'`]+|["'`]+$/g, '').replace(/\s+/g, ' ').toLowerCase()
// A name's leading number, apart (D-266): `04 Rivals` → `04`, `Rivals`; `null` when it starts with none.
export function leadingNumber(name: string): { num: string; rest: string } | null {
  const m = /^(\d{1,4})(?:[\s.·:—–-]+(.*))?$/.exec(name.trim())
  return m ? { num: m[1], rest: m[2] ?? '' } : null
}
// The signed-in person as a name on what they make (a note, a document, a member's row): their name, else their
// email (D-361's round 2: written about twelve times, `Someone` and `someone`).
export const authorName = (user: { name?: string | null; email?: string | null } | null | undefined) => user?.name || user?.email || 'Someone'
