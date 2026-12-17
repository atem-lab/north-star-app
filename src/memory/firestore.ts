// Firestore in memory, the backend's other adapter (D-494, docs/specs/demo-seam.md; first the situations' stage's, D-472): the firestore port's
// answer on the pages with no Firebase, so the app's own data code runs unchanged over it, doors and faults included
// (faults act at the doors, before it). The functions the app imports, by name, answering as the SDK does for what the app asks: documents
// and collections by path, queries (`where` with == < <= > >= != in array-contains, by a field or `documentId()`;
// `orderBy`; `limit`; `startAt`, `endBefore`), listeners that answer at once and again after every write that changes
// what they see, batches, field values (`serverTimestamp`, `deleteField`, `arrayUnion`, `arrayRemove`, `increment`).
// No rules: what the rules would refuse is a fault (`write:<place>:refused`). Never in the app's build.
import { memory } from './memory'

type Data = Record<string, unknown>
type Firestore = { type: 'firestore' }
export type DocumentReference = { type: 'document'; id: string; path: string; parent: CollectionReference; firestore: Firestore; withConverter: () => DocumentReference }
export type CollectionReference = { type: 'collection'; id: string; path: string; parent: DocumentReference | null; firestore: Firestore; withConverter: () => CollectionReference }
type Where = { kind: 'where'; field: string; op: string; value: unknown }
type Order = { kind: 'orderBy'; field: string; dir: 'asc' | 'desc' }
type Limit = { kind: 'limit'; n: number }
type Cursor = { kind: 'startAt' | 'endBefore'; values: unknown[] }
type Constraint = Where | Order | Limit | Cursor
export type Query = { type: 'query'; coll: CollectionReference; constraints: Constraint[]; firestore: Firestore; withConverter: () => Query }

const FIRESTORE: Firestore = { type: 'firestore' }
const ID = '__name__'

// ---- Set up: the app's calls when it starts; nothing to connect to.
export const initializeFirestore = () => FIRESTORE
export const getFirestore = () => FIRESTORE
export const memoryLocalCache = () => ({})
export const persistentLocalCache = () => ({})
export const connectFirestoreEmulator = () => {}

// ---- References.
const autoId = () => memory.newId(20)
const clean = (segs: string[]) => segs.flatMap((s) => String(s).split('/')).filter(Boolean)

function collRef(path: string): CollectionReference {
  const segs = path.split('/')
  const parentPath = segs.slice(0, -1).join('/')
  const ref: CollectionReference = { type: 'collection', id: segs[segs.length - 1], path, parent: parentPath ? docRef(parentPath) : null, firestore: FIRESTORE, withConverter: () => ref }
  return ref
}
function docRef(path: string): DocumentReference {
  const segs = path.split('/')
  const ref: DocumentReference = { type: 'document', id: segs[segs.length - 1], path, parent: collRef(segs.slice(0, -1).join('/')), firestore: FIRESTORE, withConverter: () => ref }
  return ref
}
const pathOf = (base: Firestore | DocumentReference | CollectionReference | Query, segs: string[]) => [...('path' in base ? [base.path] : []), ...clean(segs)].join('/')

export function collection(base: Firestore | DocumentReference | CollectionReference, ...segs: string[]): CollectionReference {
  return collRef(pathOf(base, segs))
}
export function doc(base: Firestore | CollectionReference | DocumentReference, ...segs: string[]): DocumentReference {
  // `doc(collection)`: a new id there.
  if (base.type === 'collection' && !segs.length) return docRef(`${base.path}/${autoId()}`)
  return docRef(pathOf(base, segs))
}

// ---- Field values: kept as markers until a write applies them.
const VALUE = Symbol('field value')
type FieldValue = { [VALUE]: 'server' | 'delete' | 'union' | 'remove' | 'increment'; of?: unknown }
const isValue = (v: unknown): v is FieldValue => !!v && typeof v === 'object' && VALUE in v
export const serverTimestamp = (): FieldValue => ({ [VALUE]: 'server' })
export const deleteField = (): FieldValue => ({ [VALUE]: 'delete' })
export const arrayUnion = (...of: unknown[]): FieldValue => ({ [VALUE]: 'union', of })
export const arrayRemove = (...of: unknown[]): FieldValue => ({ [VALUE]: 'remove', of })
export const increment = (n: number): FieldValue => ({ [VALUE]: 'increment', of: n })
export const documentId = () => ID

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
function applied(now: unknown, v: FieldValue): unknown {
  switch (v[VALUE]) {
    case 'server':
      return memory.now()
    case 'union':
      return [...(Array.isArray(now) ? now : []), ...(v.of as unknown[]).filter((x) => !(Array.isArray(now) && now.some((y) => same(x, y))))]
    case 'remove':
      return (Array.isArray(now) ? now : []).filter((y) => !(v.of as unknown[]).some((x) => same(x, y)))
    case 'increment':
      return (typeof now === 'number' ? now : 0) + (v.of as number)
    default:
      return undefined
  }
}

// A value written into `into` at a dotted path (an update's `a.b`), field values applied.
function put(into: Data, path: string[], v: unknown) {
  const [k, ...rest] = path
  if (rest.length) {
    if (!into[k] || typeof into[k] !== 'object') into[k] = {}
    return put(into[k] as Data, rest, v)
  }
  if (isValue(v) && v[VALUE] === 'delete') delete into[k]
  else into[k] = isValue(v) ? applied(into[k], v) : resolved(v, into[k])
}
// A plain value with field values inside it (a set's nested map) resolved.
function resolved(v: unknown, was?: unknown): unknown {
  if (isValue(v)) return applied(was, v)
  if (Array.isArray(v)) return v.map((x) => resolved(x))
  if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
    const out: Data = {}
    for (const [k, x] of Object.entries(v)) if (!(isValue(x) && x[VALUE] === 'delete')) out[k] = resolved(x, was && typeof was === 'object' ? (was as Data)[k] : undefined)
    return out
  }
  return v
}
function merged(was: Data, v: Data): Data {
  const out: Data = structuredClone(was)
  for (const [k, x] of Object.entries(v)) {
    if (x && typeof x === 'object' && !isValue(x) && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype && out[k] && typeof out[k] === 'object') out[k] = merged(out[k] as Data, x as Data)
    else put(out, [k], x)
  }
  return out
}

// ---- Writes: applied at once, every listener told after, the promise kept as the server's answer.
type Write = { ref: DocumentReference; to: (was: Data | undefined) => Data | null }
const notFound = (path: string) => Object.assign(new Error(`No document to update: ${path}`), { code: 'not-found' })
function commitAll(writes: Write[]): Promise<void> {
  // All or nothing, as a batch is: every write checked before any lands; in order, as Firestore applies a batch, so a
  // write sees the ones before it on the same doc (a card set, then moved by an arrange in the same apply).
  const staged = new Map<string, Data | null>()
  const now = (path: string) => (staged.has(path) ? (staged.get(path) ?? undefined) : (memory.docs.get(path) as Data | undefined))
  for (const w of writes) staged.set(w.ref.path, w.to(now(w.ref.path)))
  for (const [path, data] of staged) data === null ? memory.docs.delete(path) : memory.docs.set(path, data)
  memory.changed()
  return memory.answer()
}
const setWrite = (ref: DocumentReference, data: Data, opts?: { merge?: boolean }): Write => ({ ref, to: (was) => (opts?.merge && was ? merged(was, data) : (resolved(data) as Data)) })
const updateWrite = (ref: DocumentReference, data: Data): Write => ({
  ref,
  to: (was) => {
    if (!was) throw notFound(ref.path)
    const out = structuredClone(was)
    for (const [k, v] of Object.entries(data)) put(out, k.split('.'), v)
    return out
  },
})
const deleteWrite = (ref: DocumentReference): Write => ({ ref, to: () => null })

export const setDoc = (ref: DocumentReference, data: Data, opts?: { merge?: boolean }) => commitAll([setWrite(ref, data, opts)])
export const updateDoc = (ref: DocumentReference, data: Data) => {
  try {
    return commitAll([updateWrite(ref, data)])
  } catch (e) {
    return Promise.reject(e)
  }
}
export const deleteDoc = (ref: DocumentReference) => commitAll([deleteWrite(ref)])
export async function addDoc(coll: CollectionReference, data: Data) {
  const ref = doc(coll)
  await setDoc(ref, data)
  return ref
}
export function writeBatch() {
  const writes: Write[] = []
  const batch = {
    set: (ref: DocumentReference, data: Data, opts?: { merge?: boolean }) => (writes.push(setWrite(ref, data, opts)), batch),
    update: (ref: DocumentReference, data: Data) => (writes.push(updateWrite(ref, data)), batch),
    delete: (ref: DocumentReference) => (writes.push(deleteWrite(ref)), batch),
    commit: () => {
      try {
        return commitAll(writes)
      } catch (e) {
        return Promise.reject(e)
      }
    },
  }
  return batch
}

// ---- Queries.
export const where = (field: string, op: string, value: unknown): Where => ({ kind: 'where', field, op, value })
export const orderBy = (field: string, dir: 'asc' | 'desc' = 'asc'): Order => ({ kind: 'orderBy', field, dir })
export const limit = (n: number): Limit => ({ kind: 'limit', n })
export const startAt = (...values: unknown[]): Cursor => ({ kind: 'startAt', values })
export const endBefore = (...values: unknown[]): Cursor => ({ kind: 'endBefore', values })
export function query(base: CollectionReference | Query, ...more: Constraint[]): Query {
  const coll = base.type === 'query' ? base.coll : base
  const q: Query = { type: 'query', coll, constraints: [...(base.type === 'query' ? base.constraints : []), ...more], firestore: FIRESTORE, withConverter: () => q }
  return q
}

const field = (path: string, data: Data, f: string): unknown => (f === ID ? path.split('/').pop() : f.split('.').reduce<unknown>((v, k) => (v && typeof v === 'object' ? (v as Data)[k] : undefined), data))
const cmp = (a: unknown, b: unknown): number => {
  if (a === b) return 0
  if (a === undefined || a === null) return -1
  if (b === undefined || b === null) return 1
  return (a as number) < (b as number) ? -1 : 1
}
function holds(w: Where, path: string, data: Data): boolean {
  // A query's id is written as a document's own (`where(documentId(), 'in', [...])`) or a path.
  const raw = field(path, data, w.field)
  const value = w.field === ID && typeof w.value === 'object' && w.value && 'id' in w.value ? (w.value as DocumentReference).id : w.value
  if (raw === undefined && w.op !== '!=') return false
  switch (w.op) {
    case '==':
      return same(raw, value)
    case '!=':
      return raw !== undefined && !same(raw, value)
    case '<':
      return cmp(raw, value) < 0
    case '<=':
      return cmp(raw, value) <= 0
    case '>':
      return cmp(raw, value) > 0
    case '>=':
      return cmp(raw, value) >= 0
    case 'in':
      return (value as unknown[]).map((v) => (v && typeof v === 'object' && 'id' in v ? (v as DocumentReference).id : v)).some((v) => same(raw, v))
    case 'not-in':
      return !(value as unknown[]).some((v) => same(raw, v))
    case 'array-contains':
      return Array.isArray(raw) && raw.some((x) => same(x, value))
    case 'array-contains-any':
      return Array.isArray(raw) && raw.some((x) => (value as unknown[]).some((v) => same(x, v)))
    default:
      throw new Error(`Firestore in memory: the operator ${w.op} isn't kept here yet`)
  }
}

// The documents a query (or a whole collection) sees now, in its order.
function run(q: Query | CollectionReference): [string, Data][] {
  const coll = q.type === 'query' ? q.coll : q
  const cs = q.type === 'query' ? q.constraints : []
  const depth = coll.path.split('/').length + 1
  let rows = [...memory.docs].filter(([p]) => p.startsWith(`${coll.path}/`) && p.split('/').length === depth) as [string, Data][]
  for (const c of cs) if (c.kind === 'where') rows = rows.filter(([p, d]) => holds(c, p, d))
  const orders = cs.filter((c): c is Order => c.kind === 'orderBy')
  const keys = orders.length ? orders : [{ kind: 'orderBy', field: ID, dir: 'asc' } as Order]
  // A field ordered by leaves out the documents without it, as Firestore does.
  rows = rows.filter(([p, d]) => orders.every((o) => field(p, d, o.field) !== undefined))
  rows.sort(([pa, a], [pb, b]) => {
    for (const o of keys) {
      const c = cmp(field(pa, a, o.field), field(pb, b, o.field))
      if (c) return o.dir === 'desc' ? -c : c
    }
    return pa < pb ? -1 : 1
  })
  const at = (p: string, d: Data) => keys.map((o) => field(p, d, o.field))
  const before = (vals: unknown[], cut: unknown[]) => {
    for (let i = 0; i < cut.length; i++) {
      const c = cmp(vals[i], cut[i]) * (keys[i]?.dir === 'desc' ? -1 : 1)
      if (c) return c < 0
    }
    return false
  }
  for (const c of cs) {
    if (c.kind === 'startAt') rows = rows.filter(([p, d]) => !before(at(p, d), c.values))
    if (c.kind === 'endBefore') rows = rows.filter(([p, d]) => before(at(p, d), c.values))
  }
  const lim = cs.filter((c): c is Limit => c.kind === 'limit').pop()
  return lim ? rows.slice(0, lim.n) : rows
}

// ---- Snapshots.
const META = { fromCache: false, hasPendingWrites: false }
function docSnap(ref: DocumentReference, data: Data | undefined) {
  const copy = data && structuredClone(data)
  return {
    id: ref.id,
    ref,
    metadata: META,
    exists: () => copy !== undefined,
    data: () => (copy === undefined ? undefined : structuredClone(copy)),
    get: (f: string) => (copy === undefined ? undefined : field(ref.path, copy, f)),
  }
}
type DocSnap = ReturnType<typeof docSnap>
function querySnap(rows: [string, Data][], was: Map<string, string> | null) {
  const docs = rows.map(([p, d]) => docSnap(docRef(p), d))
  const now = new Map(rows.map(([p, d]) => [p, JSON.stringify(d)]))
  return {
    docs,
    size: docs.length,
    empty: !docs.length,
    metadata: META,
    forEach: (f: (d: DocSnap) => void) => docs.forEach(f),
    // What changed since this listener's last answer (all `added` the first time).
    docChanges: () => [
      ...docs.filter((d) => !was?.has(d.ref.path) || was.get(d.ref.path) !== now.get(d.ref.path)).map((d) => ({ type: was?.has(d.ref.path) ? 'modified' : 'added', doc: d })),
      ...[...(was?.keys() ?? [])].filter((p) => !now.has(p)).map((p) => ({ type: 'removed', doc: docSnap(docRef(p), undefined) })),
    ],
    keyOf: now,
  }
}

export const getDoc = async (ref: DocumentReference) => (await memory.answer(), docSnap(ref, memory.docs.get(ref.path) as Data | undefined))
export const getDocFromCache = getDoc
export const getDocs = async (q: Query | CollectionReference) => (await memory.answer(), querySnap(run(q), null))
export const getCountFromServer = async (q: Query | CollectionReference) => (await memory.answer(), { data: () => ({ count: run(q).length }) })

// A listener: its first answer at once (in a moment, as a cache would), then after each write that changes what it sees.
export function onSnapshot(target: DocumentReference | Query | CollectionReference, ...rest: unknown[]): () => void {
  const fns = rest.filter((r) => typeof r === 'function') as ((v: unknown) => void)[]
  const next = fns[0]
  let last: string | null = null
  let lastKeys: Map<string, string> | null = null
  const look = () => {
    if (target.type === 'document') {
      const data = memory.docs.get(target.path) as Data | undefined
      const key = JSON.stringify(data ?? null)
      if (key === last) return
      last = key
      next(docSnap(target, data))
      return
    }
    const rows = run(target)
    const key = JSON.stringify(rows)
    if (key === last) return
    last = key
    const snap = querySnap(rows, lastKeys)
    lastKeys = snap.keyOf
    next(snap)
  }
  return memory.listen(look)
}
