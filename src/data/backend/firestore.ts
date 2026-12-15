// The backend's firestore port (D-494, docs/specs/demo-seam.md): the only way the app reaches `firebase/firestore`, every name it
// uses and no other, typed as the SDK's. The one list of them: Firebase in memory gives each (src/memory/index.ts, by
// tsc), and in dev the page's chosen adapter answers them (choose.ts; vite.config.ts' `backendSwitch` reads this list).
// A build is one page's, its adapter the build's: Firebase in the app, memory in the demo (vite.demo.config.ts).
export {
  addDoc, arrayRemove, arrayUnion, collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, documentId,
  endBefore, getCountFromServer, getDoc, getDocFromCache, getDocs, increment, initializeFirestore, limit,
  memoryLocalCache, onSnapshot, orderBy, persistentLocalCache, query, setDoc, startAt, updateDoc, where, writeBatch,
} from 'firebase/firestore'
export type {
  CollectionReference, DocumentData, DocumentReference, DocumentSnapshot, Firestore, Query, QueryConstraint,
  QuerySnapshot, SetOptions, SnapshotListenOptions, UpdateData, WithFieldValue, WriteBatch,
} from 'firebase/firestore'
