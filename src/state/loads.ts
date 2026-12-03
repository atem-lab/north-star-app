// Loads (docs/specs/loads.md): what was loaded and how long it took, written down as it happens, so loading is
// measured where it is done and never by hand. Kept only in dev and in the measure's own build (`VITE_LOADS=1`,
// `npm run measure:loads`); in the app people use this is nothing: no list, no time taken.
// - a `part`: code fetched later than the first screen (state/part.ts), from when it was asked for to when it came
// - a `source`: a live read from the server (a listener's first answer: how many documents, the cache's or the server's)
// - a `read`: a one-time read (data/reads.ts)
// - a `call`: a server function called (data/firebase.ts `callFunction`) or a request made with fetch (state/net.ts):
//   its name and how long it took, never what was sent
// - a `write`: a write to the server (data/writes.ts): where it went and how many times (`n`), one line per place
//   however often it is written to (a cursor is written ten times a second), never what was written
// - a `hold`: something holding the loading curtain, from when it took hold to when it let go
// - a `mark`: a moment (`revealed`: the curtain let the page show)
// Read from `window.__loads` (the measure, or the console); times are milliseconds since the page began.
export type Load = { kind: 'part' | 'source' | 'read' | 'call' | 'write' | 'hold' | 'mark'; name: string; at: number; ms?: number; docs?: number; cache?: boolean; failed?: boolean; n?: number }

const ON = import.meta.env.DEV || import.meta.env.VITE_LOADS === '1'
const list: Load[] = []
if (ON && typeof window !== 'undefined') (window as unknown as { __loads: Load[] }).__loads = list

const nothing = () => {}

// Something began loading; call what it gives back when its first answer is here (once: later calls say nothing).
export function loadBegan(kind: 'part' | 'source' | 'read' | 'call' | 'hold', name: string): (more?: Pick<Load, 'docs' | 'cache' | 'failed'>) => void {
  if (!ON) return nothing
  const at = performance.now()
  let said = false
  return (more) => {
    if (said) return
    said = true
    list.push({ kind, name, at: Math.round(at), ms: Math.round(performance.now() - at), ...more })
  }
}

// Something done over and over, counted in one line: the first time it is written down, after that its `n` grows.
const counted = new Map<string, Load>()
export function loadCounted(kind: 'write', name: string) {
  if (!ON) return
  const key = `${kind}:${name}`
  const was = counted.get(key)
  if (was) return void (was.n = (was.n ?? 1) + 1)
  const line: Load = { kind, name, at: Math.round(performance.now()), n: 1 }
  counted.set(key, line)
  list.push(line)
}

export function loadMark(name: string) {
  if (ON) list.push({ kind: 'mark', name, at: Math.round(performance.now()) })
}
