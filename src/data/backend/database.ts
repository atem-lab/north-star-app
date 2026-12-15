// The backend's database port (REFACTOR-PLAN D15, docs/specs/demo-seam.md): the only way the app reaches `firebase/database`. Every
// name the app uses, and no other; its types are the SDK's. Answered by Firebase itself here; Firebase in memory is the
// other adapter (src/memory/), chosen by the page.
export {
  child, connectDatabaseEmulator, getDatabase, onChildAdded, onChildRemoved, onDisconnect, onValue, push, ref, remove,
  runTransaction, serverTimestamp, set, update,
} from 'firebase/database'
export type {
  DataSnapshot, Database, DatabaseReference, Query,
} from 'firebase/database'
