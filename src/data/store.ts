// Firestore and the Realtime Database: a signed-in page's, so the landing loads without their code (D-451,
// docs/specs/loading.md). Made once, when the first module that reads or writes loads; firebase.ts has the app and
// the sign-in.
import { connectDatabaseEmulator, getDatabase, type Database } from './backend/database'
import { connectFirestoreEmulator, initializeFirestore, memoryLocalCache, persistentLocalCache, type Firestore } from './backend/firestore'
import { firebase, useEmulators } from './firebase'

type Store = { firestore: Firestore; rtdb: Database | null }

// Null with firebase.ts' `firebase` (no config, or the onboarding's demo realm).
const store: Store | null = firebase ? init(firebase.app) : null

function init(app: NonNullable<typeof firebase>['app']): Store {
  // Offline cache: instant reloads, edits survive a flaky connection.
  // The emulator data is throwaway, so keep its cache in memory; the measure's build keeps it as the real app does,
  // so an opening answered from the cache can be measured (`npm run measure:loads`).
  const firestore = initializeFirestore(app, {
    localCache: useEmulators && import.meta.env.VITE_LOADS !== '1' ? memoryLocalCache() : persistentLocalCache(),
  })
  // Realtime Database: ephemeral presence and cursors only (D-016).
  const rtdb = app.options.databaseURL ? getDatabase(app) : null
  if (useEmulators) {
    connectFirestoreEmulator(firestore, '127.0.0.1', 8080)
    if (rtdb) connectDatabaseEmulator(rtdb, '127.0.0.1', 9010)
  }
  return { firestore, rtdb }
}

export function db(): Firestore {
  if (!store) throw new Error('Firebase is not configured')
  return store.firestore
}

// Null without a database URL in the config.
export const realtime: Database | null = store?.rtdb ?? null
