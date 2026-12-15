// The backend's firestore port (REFACTOR-PLAN D15, docs/specs/demo-seam.md): the only way the app reaches `firebase/firestore`. Every
// name the app uses, and no other; its types are the SDK's. Answered by Firebase itself here; Firebase in memory is the
// other adapter (src/memory/), chosen by the page.
export {
  addDoc, arrayRemove, arrayUnion, collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, documentId,
  endBefore, getCountFromServer, getDoc, getDocFromCache, getDocs, increment, initializeFirestore, limit,
  memoryLocalCache, onSnapshot, orderBy, persistentLocalCache, query, setDoc, startAt, updateDoc, where, writeBatch,
} from 'firebase/firestore'
export type {
  CollectionReference, DocumentData, DocumentReference, DocumentSnapshot, Firestore, Query, QueryConstraint,
  QuerySnapshot, SetOptions, SnapshotListenOptions, UpdateData, WithFieldValue, WriteBatch,
} from 'firebase/firestore'
