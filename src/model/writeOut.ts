// A recording written out (D-521, docs/specs/media.md §8e): what it costs, where it is cut, and what is kept of it.
// Shared by the server that does it (functions/src/writeOut.ts) and the app that shows it. Pure.

// OpenAI's model for recorded files: only the words, no times and no speakers, so the times are ours: it is cut at the
// pauses, and each stretch is a line with the moment it starts.
export const WRITE_OUT_MODEL = 'gpt-transcribe'
// What a minute costs, in millionths of a dollar ($0.0045, OpenAI's price page, 2026-12-19).
export const WRITE_OUT_MINUTE = 4500
// A stretch's length in seconds, and the longest recording that is written out.
export const STRETCH = { least: 10, most: 30 }
export const WRITE_OUT_MAX_S = 4 * 3600
// A writing that hasn't said anything for this long has died with its server: it can be asked for again.
export const WRITE_OUT_STALE_MS = 5 * 60_000

export const writeOutMicro = (seconds: number) => Math.ceil((Math.max(0, seconds) / 60) * WRITE_OUT_MINUTE)

// One stretch: where it starts (seconds) and what is said in it; `failed`: it couldn't be written, said in its place.
export type SpokenLine = { t: number; text: string; failed?: true }
// Kept in the recording's content, written only by the server. `done` of `total` stretches while it works.
export type WrittenOut = {
  lines: SpokenLine[]
  writing?: { state: 'working' | 'done' | 'failed'; run: string; by: string; at: number; updatedAt: number; done: number; total: number; why?: string }
}
export const isWorking = (w: WrittenOut['writing'], now: number) => w?.state === 'working' && now - w.updatedAt < WRITE_OUT_STALE_MS

export type Pause = { start: number; end: number }
// Where a recording `length` seconds long is cut: at the middle of the longest pause between ten and thirty seconds on,
// else at thirty. The last stretch may be shorter.
export function cutsAt(pauses: readonly Pause[], length: number): number[] {
  const cuts: number[] = []
  let at = 0
  while (length - at > STRETCH.most) {
    const [lo, hi] = [at + STRETCH.least, Math.min(at + STRETCH.most, length - 1)]
    let best: { at: number; long: number } | null = null
    for (const p of pauses) {
      const [from, to] = [Math.max(p.start, lo), Math.min(p.end, hi)]
      if (to > from && (!best || p.end - p.start >= best.long)) best = { at: (from + to) / 2, long: p.end - p.start }
    }
    at = Math.round((best?.at ?? hi) * 100) / 100
    cuts.push(at)
  }
  return cuts
}
// Whether nothing is said between two moments: not sent at all (a model asked to write silence makes words up).
export function silentIn(pauses: readonly Pause[], from: number, to: number): boolean {
  const quiet = pauses.reduce((n, p) => n + Math.max(0, Math.min(p.end, to) - Math.max(p.start, from)), 0)
  return to - from - quiet < 0.3
}
// When the first of it is said, so a line that begins with a pause starts where someone speaks.
export function firstSaid(pauses: readonly Pause[], from: number, to: number): number {
  const p = pauses.find((x) => x.start <= from + 0.3 && x.end > from)
  return p && p.end < to ? Math.round(Math.max(from, p.end - 0.2) * 100) / 100 : from
}
export const wordsIn = (lines: readonly SpokenLine[]) => lines.reduce((n, l) => n + (l.text.match(/\S+/g)?.length ?? 0), 0)
