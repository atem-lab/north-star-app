// The Realtime Database in memory, the backend's other adapter (D-494, docs/specs/demo-seam.md; first the situations' stage's, D-472):
// the database port's answer on the pages with no Firebase. A tree of values by path; `onValue`, `onChildAdded`,
// `onChildRemoved` answer at once and after each write that changes what they see; `push` makes the next key;
// `serverTimestamp()` is the clock; `onDisconnect` is kept but never runs (the page is the whole session).
// No rules: what they'd refuse is a fault. Never in the app's build.
import { memory } from './memory'

type Db = { type: 'database' }
export type Ref = { key: string | null; path: string; parent: Ref | null; root: Ref; ref: Ref; toString: () => string }
const DB: Db = { type: 'database' }
export const ORIGIN = 'https://memory.local'

export const getDatabase = () => DB
export const connectDatabaseEmulator = () => {}

const segs = (path: string) => path.split('/').filter(Boolean)
function refAt(path: string): Ref {
  const s = segs(path)
  const p = s.join('/')
  const ref: Ref = {
    key: s.length ? s[s.length - 1] : null,
    path: p,
    get parent() {
      return s.length ? refAt(s.slice(0, -1).join('/')) : null
    },
    get root() {
      return refAt('')
    },
    // A query's reference; a reference is its own.
    get ref() {
      return ref
    },
    toString: () => `${ORIGIN}/${s.map(encodeURIComponent).join('/')}`,
  }
  return ref
}
export const ref = (_db?: Db, path = '') => refAt(path)
export const child = (parent: Ref, path: string) => refAt(`${parent.path}/${path}`)

// ---- The tree.
const SERVER_TIME = '.sv'
export const serverTimestamp = () => ({ [SERVER_TIME]: 'timestamp' })
function resolved(v: unknown): unknown {
  if (v && typeof v === 'object') {
    if (SERVER_TIME in v) return memory.now()
    const out: Record<string, unknown> = {}
    for (const [k, x] of Object.entries(v)) if (x !== null && x !== undefined) out[k] = resolved(x)
    return Object.keys(out).length ? out : null
  }
  return v
}
// The connection as the client sees it: always on, the server's clock the browser's.
const INFO: Record<string, unknown> = { connected: true, serverTimeOffset: 0 }
function valueAt(path: string): unknown {
  if (path.startsWith('.info/')) return INFO[path.slice(6)] ?? null
  return segs(path).reduce<unknown>((v, k) => (v && typeof v === 'object' ? (v as Record<string, unknown>)[k] : undefined), memory.tree) ?? null
}
function setAt(path: string, v: unknown) {
  const s = segs(path)
  if (!s.length) {
    memory.tree = (resolved(v) as Record<string, unknown>) ?? {}
    return
  }
  let node = memory.tree as Record<string, unknown>
  for (const k of s.slice(0, -1)) {
    if (!node[k] || typeof node[k] !== 'object') node[k] = {}
    node = node[k] as Record<string, unknown>
  }
  const value = resolved(v)
  if (value === null || value === undefined) delete node[s[s.length - 1]]
  else node[s[s.length - 1]] = value
  prune(s.slice(0, -1))
}
// An empty object is no value: drop the branches a removal left empty.
function prune(s: string[]) {
  for (let i = s.length; i > 0; i--) {
    const parent = valueAt(s.slice(0, i - 1).join('/')) as Record<string, unknown> | null
    const here = parent?.[s[i - 1]]
    if (parent && here && typeof here === 'object' && !Object.keys(here).length) delete parent[s[i - 1]]
  }
}
const wrote = () => (memory.changed(), memory.answer())

export const set = (r: Ref, v: unknown) => (setAt(r.path, v), wrote())
export const remove = (r: Ref) => (setAt(r.path, null), wrote())
export function update(r: Ref, values: Record<string, unknown>) {
  for (const [k, v] of Object.entries(values)) setAt(`${r.path}/${k}`, v)
  return wrote()
}
export function push(r: Ref, v?: unknown) {
  const next = child(r, `-${memory.newId(19)}`)
  const done = v === undefined ? Promise.resolve() : set(next, v)
  return Object.assign(next, { then: done.then.bind(done), catch: done.catch.bind(done) })
}
export async function runTransaction(r: Ref, change: (now: unknown) => unknown) {
  const now = valueAt(r.path)
  const next = change(structuredClone(now))
  if (next === undefined) return { committed: false, snapshot: snap(r, now) }
  await set(r, next)
  return { committed: true, snapshot: snap(r, valueAt(r.path)) }
}
// Kept, never run: the page is the whole session.
export const onDisconnect = () => ({ set: () => Promise.resolve(), update: () => Promise.resolve(), remove: () => Promise.resolve(), cancel: () => Promise.resolve() })

// ---- Snapshots and listeners.
type Snap = { key: string | null; ref: Ref; val: () => unknown; exists: () => boolean; child: (p: string) => Snap; forEach: (f: (c: Snap) => boolean | void) => boolean; size: number }
function snap(r: Ref, v: unknown): Snap {
  const copy = v === null || v === undefined ? null : structuredClone(v)
  const kids = copy && typeof copy === 'object' ? Object.keys(copy).sort() : []
  return {
    key: r.key,
    ref: r,
    val: () => (copy === null ? null : structuredClone(copy)),
    exists: () => copy !== null,
    child: (p) => snap(child(r, p), segs(p).reduce<unknown>((x, k) => (x && typeof x === 'object' ? (x as Record<string, unknown>)[k] : null), copy)),
    forEach: (f) => kids.some((k) => f(snap(child(r, k), (copy as Record<string, unknown>)[k])) === true),
    size: kids.length,
  }
}

export function onValue(r: Ref, next: (s: Snap) => void, ...rest: unknown[]): () => void {
  const opts = rest.find((x) => x && typeof x === 'object') as { onlyOnce?: boolean } | undefined
  let last: string | null = null
  let off = () => {}
  off = memory.listen(() => {
    const v = valueAt(r.path)
    const key = JSON.stringify(v)
    if (key === last) return
    last = key
    next(snap(r, v))
    if (opts?.onlyOnce) off()
  })
  return () => off()
}

function onChildren(r: Ref, next: (s: Snap) => void, which: 'added' | 'removed'): () => void {
  let had = new Map<string, unknown>()
  let first = true
  return memory.listen(() => {
    const v = valueAt(r.path)
    const now = new Map(v && typeof v === 'object' ? Object.entries(v) : [])
    if (which === 'added') for (const [k, x] of now) if (!had.has(k)) next(snap(child(r, k), x))
    if (which === 'removed' && !first) for (const [k, x] of had) if (!now.has(k)) next(snap(child(r, k), x))
    had = now
    first = false
  })
}
export const onChildAdded = (r: Ref, next: (s: Snap) => void) => onChildren(r, next, 'added')
export const onChildRemoved = (r: Ref, next: (s: Snap) => void) => onChildren(r, next, 'removed')
