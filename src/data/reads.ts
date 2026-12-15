// Reads from the server outside the React hooks (D-458, docs/specs/loads.md): the one home of a read written as a
// call (the hooks, data/hooks.ts, are the other; check:kit's `rawRead` refuses one anywhere else). Each is written to
// the loads list (state/loads.ts), so what a moment reads is measured where it is read; and a live one must say what
// a failure does, since a listener with nothing for that fails without a word.
// - once: `fetchCount`, `fetchDoc`, `fetchDocs`, `fetchDocCached` (the browser's cache only, never the server), `fetchFile` (a
//   file's bytes from Storage)
// - live, Firestore: `watchDoc`, `watchQuery`
// - live, the Realtime Database: `watchValue` (`once`: its first answer only), `watchAdded`, `watchRemoved`
import { getCountFromServer, getDoc, getDocFromCache, getDocs, onSnapshot, type CollectionReference, type DocumentData, type DocumentReference, type DocumentSnapshot, type Query, type QuerySnapshot, type SnapshotListenOptions } from './backend/firestore'
import { onChildAdded, onChildRemoved, onValue, type DataSnapshot, type Query as RtQuery } from './backend/database'
import { loadBegan } from '../state/loads'
import { firebaseStorage } from './data.parts'
import { storageOf } from './firebase'
import { faultyListen, faulty } from '../situations/faults'


async function once<S>(what: string, read: () => Promise<S>, docs: (s: S) => number): Promise<S> {
  const answered = loadBegan('read', what)
  try {
    const s = await (import.meta.env.DEV ? faulty('read', what, read) : read())
    answered({ docs: docs(s) })
    return s
  } catch (e) {
    answered({ failed: true })
    throw e
  }
}

export const fetchDoc = <T = DocumentData>(ref: DocumentReference<T>): Promise<DocumentSnapshot<T>> => once(ref.path, () => getDoc(ref), (s) => (s.exists() ? 1 : 0))
export const fetchDocCached = <T = DocumentData>(ref: DocumentReference<T>): Promise<DocumentSnapshot<T>> => getDocFromCache(ref)
// `what`: the query's name for the measure (a whole collection names itself by its path).
export const fetchDocs = <T = DocumentData>(q: Query<T>, what?: string): Promise<QuerySnapshot<T>> => once(what ?? (q as CollectionReference<T>).path ?? 'a query', () => getDocs(q), (s) => s.size)

// How many documents a query holds, counted by the server (one small read, none of the documents).
export const fetchCount = (q: Query, what: string): Promise<number> => once(`count: ${what}`, () => getCountFromServer(q), () => 0).then((s) => s.data().count)

// A listener started through the faults in dev (situations.md §3), as it is elsewhere.
const listen = (name: string, start: () => () => void, fail: (e: Error) => void) => (import.meta.env.DEV ? faultyListen(name, start, fail) : start())

export function watchDoc<T = DocumentData>(ref: DocumentReference<T>, on: (snap: DocumentSnapshot<T>) => void, fail: (e: Error) => void, opts: SnapshotListenOptions = {}): () => void {
  const answered = loadBegan('source', ref.path)
  const failed = (e: Error) => (answered({ failed: true }), fail(e))
  return listen(ref.path, () => onSnapshot(ref, opts, (s) => (answered({ docs: s.exists() ? 1 : 0, cache: s.metadata.fromCache }), on(s)), failed), failed)
}

export function watchQuery<T = DocumentData>(q: Query<T>, what: string, on: (snap: QuerySnapshot<T>) => void, fail: (e: Error) => void): () => void {
  const answered = loadBegan('source', what)
  const failed = (e: Error) => (answered({ failed: true }), fail(e))
  return listen(what, () => onSnapshot(q, (s) => (answered({ docs: s.size, cache: s.metadata.fromCache }), on(s)), failed), failed)
}

const rtName = (q: RtQuery) => `rtdb:${decodeURIComponent(q.ref.toString().replace(/^https?:\/\/[^/]+/, '')) || '/'}`

export function watchValue(q: RtQuery, on: (snap: DataSnapshot) => void, fail: (e: Error) => void, once = false): () => void {
  const answered = loadBegan('source', rtName(q))
  const failed = (e: Error) => (answered({ failed: true }), fail(e))
  return listen(rtName(q), () => onValue(q, (s) => (answered({ docs: s.exists() ? 1 : 0 }), on(s)), failed, { onlyOnce: once }), failed)
}

export function watchAdded(q: RtQuery, on: (snap: DataSnapshot) => void, fail: (e: Error) => void): () => void {
  const answered = loadBegan('source', `${rtName(q)} +`)
  const failed = (e: Error) => (answered({ failed: true }), fail(e))
  return listen(`${rtName(q)} +`, () => onChildAdded(q, (s) => (answered({ docs: 1 }), on(s)), failed), failed)
}

export function watchRemoved(q: RtQuery, on: (snap: DataSnapshot) => void, fail: (e: Error) => void): () => void {
  return listen(`${rtName(q)} −`, () => onChildRemoved(q, on, fail), fail)
}

// A file's bytes from Storage, read through the rules (never a download link, which anyone holding it could open).
// Counted by the folder it is in, not by its name (a file's name is the person's own).
export function fetchFile(path: string): Promise<Blob> {
  return once(`file: ${path.split('/').slice(0, -1).join('/')}`, () => Promise.all([storageOf(), firebaseStorage.load()]).then(([st, { ref, getBlob }]) => getBlob(ref(st, path))), () => 1)
}
