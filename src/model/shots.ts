// A site's pictures, kept over time (D-526, docs/specs/media.md §8f): what one is, and how many a link keeps. Shared with
// the server, which takes and keeps them (functions/src/shots.ts).

// At most this many a link: then it says so and someone deletes one.
export const SHOTS_MAX = 24
// How much of a page's words is kept with its picture.
export const SHOT_WORDS_MAX = 20_000
// A picture of one's own, put where the site wouldn't let one be taken.
export const SHOT_BYTES_MAX = 3 * 1024 * 1024
// The widest and tallest a picture is kept.
export const SHOT_SIDE_MAX = 8000

// The newest one, on the link's own summary: a canvas reads one document.
export type LinkShot = { id: string; at: number; path: string; thumb: string; width: number; height: number; covered?: boolean }
// One of them (`documents/{id}/shots/{sid}`), its words apart (`…/words/body`): read only when two days are compared.
export type Shot = Omit<LinkShot, 'id'> & { uid: string; name: string; by: 'site' | 'person' }

const KINDS = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg' } as const
export const shotType = (path: string) => KINDS[path.split('.').pop() as keyof typeof KINDS] ?? KINDS.webp
// The summary's word on a shot, the newest of what's left; none, nothing.
export function newestShot(shots: (Shot & { id: string })[]): LinkShot | null {
  const s = [...shots].sort((a, b) => b.at - a.at || (a.id < b.id ? 1 : -1))[0]
  return s ? { id: s.id, at: s.at, path: s.path, thumb: s.thumb, width: s.width, height: s.height, ...(s.covered && { covered: true }) } : null
}

// Who may take, put or delete one: its author, or an owner or editor once it's shared; never a viewer.
export const mayShoot = (uid: string | undefined, role: string | null | undefined, d: { uid?: unknown; shared?: unknown }) => (role === 'owner' || role === 'editor') && !!uid && (d.uid === uid || d.shared === true)

// One picture of a link as the picture it is: what draws, crops and pins a picture takes it as any other.
export function shotPicture<D extends { kind: string }>(d: D, s: LinkShot) {
  return { ...d, kind: 'image' as const, path: s.path, thumbPath: s.thumb, width: s.width, height: s.height, shot: s }
}
// The top of it, as much as a box `w` × `h` holds at its width: what a piece shows until someone crops it.
export function topOf(s: { width: number; height: number }, w: number, h: number) {
  const part = (h / w) * (s.width / s.height)
  return part >= 1 || !(part > 0) ? undefined : { x: 0, y: 0, w: 1, h: part }
}

const day = (t: number) => {
  const d = new Date(t)
  return `${d.getDate()} ${d.toLocaleString('en', { month: 'short' })} ${d.getFullYear()}`
}
// A day as a row of them says it: `19 Dec 2026`, with the clock when another is from that day too.
export function shotDays(shots: { id: string; at: number }[]): Map<string, string> {
  const count = new Map<string, number>()
  for (const s of shots) count.set(day(s.at), (count.get(day(s.at)) ?? 0) + 1)
  return new Map(shots.map((s) => [s.id, count.get(day(s.at))! > 1 ? `${day(s.at)}, ${new Date(s.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : day(s.at)]))
}

// ---- What changed in a page's words between two days

export type WordChange = { was?: string; now?: string }
const SAME_LINE = 0.6
// Lines looked through for one that became another; a page changed more than this is said line by line.
const PAIRED_MAX = 400

const linesOf = (text: string) => text.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean)
// The lines of `a` that `b` lacks, as many times as it lacks them; where a line stands doesn't matter, so one more at
// the top changes one line and not the page.
function lacking(a: string[], b: string[]) {
  const left = new Map<string, number>()
  for (const l of b) left.set(l, (left.get(l) ?? 0) + 1)
  return a.flatMap((l, i) => {
    const n = left.get(l) ?? 0
    if (n) left.set(l, n - 1)
    return n ? [] : [{ l, i }]
  })
}
const wordSet = (l: string) => new Set(l.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((w) => (/^\d+$/.test(w) ? '#' : w)))
function alike(a: Set<string>, b: Set<string>) {
  if (!a.size || !b.size) return 0
  let both = 0
  for (const w of a) if (b.has(w)) both++
  return (2 * both) / (a.size + b.size)
}

// In the order of the page now: a line that became another (`€25 a month` → `€29 a month`), one that is new, and after
// them the ones gone.
export function wordsChanged(was: string, now: string): WordChange[] {
  const [a, b] = [linesOf(was), linesOf(now)]
  const gone = lacking(a, b).map((x) => ({ ...x, words: wordSet(x.l), taken: false }))
  const come = lacking(b, a)
  const pair = gone.length <= PAIRED_MAX && come.length <= PAIRED_MAX
  const out: WordChange[] = come.map(({ l }) => {
    const words = wordSet(l)
    let best: (typeof gone)[number] | undefined
    let like = SAME_LINE
    if (pair)
      for (const g of gone) {
        if (g.taken) continue
        const k = alike(g.words, words)
        if (k > like || (!best && k === like)) [best, like] = [g, k]
      }
    if (!best) return { now: l }
    best.taken = true
    return { was: best.l, now: l }
  })
  return [...out, ...gone.filter((g) => !g.taken).map((g) => ({ was: g.l }))]
}

// What the agent reads of a link (the app's and the server's loader both ask here): what its newest picture with words
// says, then what changed since the one before. `at` is the link's newest picture, so a newer one is read anew.
export async function linkBody(shots: ({ id: string } & Pick<Shot, 'at' | 'by'>)[], words: (id: string) => Promise<string>): Promise<{ text: string; at: number } | null> {
  const sorted = [...shots].sort((a, b) => b.at - a.at)
  const said: { at: number; text: string }[] = []
  for (const s of sorted) {
    if (said.length === 2) break
    const text = s.by === 'site' ? await words(s.id) : ''
    if (text) said.push({ at: s.at, text })
  }
  const [now, before] = said
  if (!now) return null
  const changed = before ? wordsChanged(before.text, now.text) : []
  return {
    at: sorted[0].at,
    text: [
      `# The page on ${day(now.at)}`,
      now.text,
      ...(before ? [`# Changed since ${day(before.at)}`, ...(changed.length ? changed.map((c) => (c.was && c.now ? `was: ${c.was} | now: ${c.now}` : c.now ? `new: ${c.now}` : `gone: ${c.was}`)) : ['(nothing in its words)'])] : []),
    ].join('\n'),
  }
}
