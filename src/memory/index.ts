// Firebase in memory as the backend's adapter (D-494, docs/specs/demo-seam.md): every port's names, checked here
// against the port itself (a name the app starts using from Firebase fails tsc until memory has it too). A page that has
// no Firebase gives it to `chooseBackend` (data/backend/choose.ts) in its entry's first line, with its `memory.host`.
import * as app from './app'
import * as auth from './auth'
import * as database from './database'
import * as firestore from './firestore'
import * as functions from './functions'
import * as storage from './storage'
import type { Backend } from '../data/backend/choose'
import type * as AppPort from '../data/backend/app'
import type * as AuthPort from '../data/backend/auth'
import type * as DatabasePort from '../data/backend/database'
import type * as FirestorePort from '../data/backend/firestore'
import type * as FunctionsPort from '../data/backend/functions'
import type * as StoragePort from '../data/backend/storage'

const gives = <Port extends object>(m: Record<keyof Port, unknown>) => m

export const memoryBackend: Backend = {
  app: gives<typeof AppPort>(app),
  auth: gives<typeof AuthPort>(auth),
  database: gives<typeof DatabasePort>(database),
  firestore: gives<typeof FirestorePort>(firestore),
  functions: gives<typeof FunctionsPort>(functions),
  storage: gives<typeof StoragePort>(storage),
}
export { memory, type Host, type Person } from './memory'
