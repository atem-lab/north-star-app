// Writes to the server (D-458, docs/specs/loads.md): the one home of a write written as a call, as data/reads.ts is
// for reads (check:kit's `rawWrite` refuses one anywhere else). Each is counted in the loads list (state/loads.ts:
// what was written to and how many times, never what was written), so what a moment writes is known as what it
// reads is.
// The workspace's own content does not come here by hand: it goes through `tracked` (history.ts), which records the
// undo step and refuses while the workspace is not whole or is read only. What is written here directly is what has
// no undo: who is in a workspace, a thread's messages, what someone has read, presence, a file's bytes.
// - Firestore: `putDoc`, `patchDoc`, `dropDoc`, `addOne`, `newBatch` (its `commit` is the write)
// - Storage: `sendFile`
// - the Realtime Database: `rtSet`, `rtUpdate`, `rtRemove`, `rtPush`, `rtTransact`, `whenGone` (what the server does
//   when this tab goes)
import { addDoc, deleteDoc, setDoc, updateDoc, writeBatch, type CollectionReference, type DocumentData, type DocumentReference, type SetOptions, type UpdateData, type WithFieldValue, type WriteBatch } from 'firebase/firestore'
import { onDisconnect, push, remove, runTransaction, set, update, type DatabaseReference } from 'firebase/database'
import { loadCounted } from '../state/loads'
import { firebaseStorage } from './data.parts'
import { storageOf } from './firebase'
import { db } from './store'

// A document's place without its own id: `workspaces/x/cards/y` counts under `workspaces/x/cards`.
const place = (path: string) => path.split('/').slice(0, -1).join('/')
const rtPlace = (r: DatabaseReference) => `rtdb:${decodeURIComponent(r.toString().replace(/^https?:\/\/[^/]+/, '')).split('/').slice(0, 3).join('/')}`

export function putDoc<T extends DocumentData>(ref: DocumentReference<T>, data: WithFieldValue<T>, opts?: SetOptions): Promise<void> {
  loadCounted('write', place(ref.path))
  return opts ? setDoc(ref, data, opts) : setDoc(ref, data)
}
export function patchDoc<T extends DocumentData>(ref: DocumentReference<T>, data: UpdateData<T>): Promise<void> {
  loadCounted('write', place(ref.path))
  return updateDoc(ref, data)
}
export function dropDoc(ref: DocumentReference): Promise<void> {
  loadCounted('write', place(ref.path))
  return deleteDoc(ref)
}
export function addOne<T extends DocumentData>(coll: CollectionReference<T>, data: WithFieldValue<T>): Promise<DocumentReference<T>> {
  loadCounted('write', coll.path)
  return addDoc(coll, data)
}
// A batch: counted once, when it is committed.
export function newBatch(): WriteBatch {
  const batch = writeBatch(db())
  const commit = batch.commit.bind(batch)
  batch.commit = () => (loadCounted('write', 'a batch'), commit())
  return batch
}

// A file's bytes into Storage. Counted by the folder it goes to, not by its name (a file's name is the person's own).
export async function sendFile(path: string, bytes: Blob | Uint8Array, contentType: string): Promise<void> {
  loadCounted('write', `file: ${place(path)}`)
  const [st, { ref, uploadBytes }] = await Promise.all([storageOf(), firebaseStorage.load()])
  await uploadBytes(ref(st, path), bytes, { contentType })
}

export const rtSet = (r: DatabaseReference, value: unknown) => (loadCounted('write', rtPlace(r)), set(r, value))
export const rtUpdate = (r: DatabaseReference, values: object) => (loadCounted('write', rtPlace(r)), update(r, values))
export const rtRemove = (r: DatabaseReference) => (loadCounted('write', rtPlace(r)), remove(r))
// With a value it writes; with none it only makes the next key.
export const rtPush = (r: DatabaseReference, value?: unknown) => (value === undefined ? push(r) : (loadCounted('write', rtPlace(r)), push(r, value)))
export const rtTransact = (r: DatabaseReference, change: (now: any) => unknown) => (loadCounted('write', rtPlace(r)), runTransaction(r, change)) // eslint-disable-line @typescript-eslint/no-explicit-any
export const whenGone = (r: DatabaseReference) => onDisconnect(r)
