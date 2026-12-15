// The backend's database port (D-494, docs/specs/demo-seam.md): the only way the app reaches `firebase/database`, every name it
// uses and no other, typed as the SDK's. The one list of them: Firebase in memory gives each (src/memory/index.ts, by
// tsc), and in dev the page's chosen adapter answers them (choose.ts; vite.config.ts' `backendSwitch` reads this list).
// A build is one page's, its adapter the build's: Firebase in the app, memory in the demo (vite.demo.config.ts).
export {
  child, connectDatabaseEmulator, getDatabase, onChildAdded, onChildRemoved, onDisconnect, onValue, push, ref, remove,
  runTransaction, serverTimestamp, set, update,
} from 'firebase/database'
export type {
  DataSnapshot, Database, DatabaseReference, Query,
} from 'firebase/database'
