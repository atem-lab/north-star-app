// The backend's storage port (REFACTOR-PLAN D15, docs/specs/demo-seam.md): the only way the app reaches `firebase/storage`. Every
// name the app uses, and no other; its types are the SDK's. Answered by Firebase itself here; Firebase in memory is the
// other adapter (src/memory/), chosen by the page.
export {
  connectStorageEmulator, getBlob, getStorage, ref, uploadBytes,
} from 'firebase/storage'
export type {
  FirebaseStorage,
} from 'firebase/storage'
