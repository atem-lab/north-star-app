// `firebase/storage` on the situations' stage (D-472, docs/specs/situations.md §4): files kept in memory by path. Never in
// a build of the app.
import { memory } from './memory'

type FileRef = { fullPath: string }
export const getStorage = () => ({ type: 'storage' })
export const connectStorageEmulator = () => {}
export const ref = (_st: unknown, path: string): FileRef => ({ fullPath: path })
export async function uploadBytes(r: FileRef, bytes: Blob | Uint8Array, meta?: { contentType?: string }) {
  await memory.answer()
  memory.files.set(r.fullPath, bytes instanceof Blob ? bytes : new Blob([bytes as BlobPart], { type: meta?.contentType }))
  return { ref: r }
}
export async function getBlob(r: FileRef) {
  await memory.answer()
  const f = memory.files.get(r.fullPath)
  if (!f) throw Object.assign(new Error('No file there.'), { code: 'storage/object-not-found' })
  return f
}
