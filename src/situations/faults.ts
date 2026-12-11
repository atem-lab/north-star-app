// Faults: a situation's conditions made true at the doors everything passes through (D-472, docs/specs/situations.md
// §3). Dev only, never in a build: every door asks here behind `import.meta.env.DEV`, which the build reads as false
// and drops with this module (check:bundle refuses a build holding `FAULTS_SAID`, which every door's question reaches).
// Nothing here runs when imported.
//
// A fault names a door, a part of the name that door counts under in the loads list (state/loads.ts), and what
// happens. Given by the address, `?fault=<door>:<name part>:<how>[:<ms>]` (several `fault=`), or by a stage
// (`setFaults`). The names are the measure's: a part's (`backoffice`), a read's or listener's path
// (`workspaces/w1/cards`), a write's place (`workspaces/w1/cards`, a batch by every place it writes), a function's
// (`function: setOwnKey`), a fetch's (`openai`), a throw point's (`shell`).
// Examples: `fault=code:backoffice:offline`, `fault=listen:cards:fails`, `fault=write:pieces:refused`,
// `fault=call:setOwnKey:slow:4000`, `fault=throw:curtain:throws`.

export type Door = 'code' | 'listen' | 'read' | 'write' | 'call' | 'fetch' | 'throw'
// fails: the server or the network said no; refused: the rules said no; offline: the browser is offline and the
// code can't come; new-version: online, this version's code is gone; slow: it comes, `ms` late; hangs: it never
// comes; throws: it throws while it runs (a throw point).
export type How = 'fails' | 'refused' | 'offline' | 'new-version' | 'slow' | 'hangs' | 'throws'
export type Fault = { door: Door; name: string; how: How; ms?: number }

const DOORS: readonly Door[] = ['code', 'listen', 'read', 'write', 'call', 'fetch', 'throw']
const HOWS: readonly How[] = ['fails', 'refused', 'offline', 'new-version', 'slow', 'hangs', 'throws']
const SLOW_MS = 2000 // tokens-ok: a slow answer's default wait in a situation, not a design value

// `door:name:how[:ms]`; the name may hold colons (`function: setOwnKey`, `rtdb:/presence`).
export function parseFault(text: string): Fault | null {
  const bits = text.split(':')
  const ms = /^\d+$/.test(bits[bits.length - 1]) ? Number(bits.pop()) : undefined
  const how = bits.pop() as How
  const door = bits.shift() as Door
  const name = bits.join(':').trim()
  if (!DOORS.includes(door) || !HOWS.includes(how) || !name) return null
  return { door, name, how, ...(ms !== undefined && { ms }) }
}

// Said in the console when faults are on; check:bundle looks for these words in a build (scripts/check-bundle.mjs).
const FAULTS_SAID = 'situations: faults at the doors'

let given: Fault[] | null = null
export function setFaults(faults: Fault[]) {
  given = faults
}
function faults(): Fault[] {
  if (given) return given
  const search = typeof location === 'undefined' ? '' : location.search
  given = new URLSearchParams(search)
    .getAll('fault')
    .map(parseFault)
    .filter((f): f is Fault => !!f)
  if (given.length) console.info(FAULTS_SAID, given)
  return given
}

export const faultAt = (door: Door, name: string): Fault | null => faults().find((f) => f.door === door && name.includes(f.name)) ?? null

// The error each door would really see, so the app says what it would say.
function errorOf(f: Fault, name: string): Error {
  switch (f.how) {
    case 'offline':
    case 'new-version':
      // Offline is the browser's word on it (state/reload.ts reads it); the error is the same either way.
      if (f.how === 'offline' && typeof navigator !== 'undefined') Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false })
      return new TypeError(`Failed to fetch dynamically imported module: ${name}`)
    case 'refused':
      return Object.assign(new Error(f.door === 'call' ? '' : 'Missing or insufficient permissions.'), { code: 'permission-denied' })
    default:
      // A function's own words are empty, so the caller's fallback is said, as when it fails for real.
      return Object.assign(new Error(f.door === 'call' ? '' : `${name}: unavailable`), { code: 'unavailable' })
  }
}

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

// A door that answers once (code, a read, a write, a call, a fetch).
export async function faulty<T>(door: Door, name: string, go: () => Promise<T>): Promise<T> {
  const f = faultAt(door, name)
  if (!f) return go()
  if (f.how === 'slow') return wait(f.ms ?? SLOW_MS).then(go)
  if (f.how === 'hangs') return new Promise<T>(() => {})
  throw errorOf(f, name)
}

// A listener: starts late, never answers, or fails as it starts. Gives back what lets go of it.
export function faultyListen(name: string, start: () => () => void, fail: (e: Error) => void): () => void {
  const f = faultAt('listen', name)
  if (!f) return start()
  if (f.how === 'hangs') return () => {}
  let off: (() => void) | null = null
  const t = setTimeout(() => (f.how === 'slow' ? (off = start()) : fail(errorOf(f, name))), f.how === 'slow' ? (f.ms ?? SLOW_MS) : 0)
  return () => (clearTimeout(t), off?.())
}

// A named place that throws while drawing (`throw:shell:throws`): the shell, the backdrop, the curtain.
export function faultPoint(name: string) {
  const f = faultAt('throw', name)
  if (f) throw new Error(`${name}: thrown by a situation's fault`)
}
