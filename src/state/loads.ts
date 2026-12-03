// Loads (docs/specs/loads.md): what was loaded and how long it took, written down as it happens, so loading is
// measured where it is done and never by hand. Kept only in dev and in the measure's own build (`VITE_LOADS=1`,
// `npm run measure:loads`); in the app people use this is nothing: no list, no time taken.
// - a `part`: code fetched later than the first screen (state/part.ts), from when it was asked for to when it came
// - a `source`: a live read from the server (a listener's first answer: how many documents, the cache's or the server's)
// - a `read`: a one-time read (data/reads.ts)
// - a `call`: a server function called (data/firebase.ts `callFunction`) or a request made with fetch (state/net.ts):
//   its name and how long it took, never what was sent
// - a `hold`: something holding the loading curtain, from when it took hold to when it let go
// - a `mark`: a moment (`revealed`: the curtain let the page show)
// Read from `window.__loads` (the measure, or the console); times are milliseconds since the page began.
export type Load = { kind: 'part' | 'source' | 'read' | 'call' | 'hold' | 'mark'; name: string; at: number; ms?: number; docs?: number; cache?: boolean; failed?: boolean }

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

export function loadMark(name: string) {
  if (ON) list.push({ kind: 'mark', name, at: Math.round(performance.now()) })
}
