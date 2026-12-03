// The data layer's later code (D-458, docs/specs/loads.md): Firebase's Functions and Storage come the first time
// something asks for them, presence when signing out needs it (it brings the Realtime Database, which a signed-out
// landing never loads).
import { part } from '../state/part'

export const firebaseFunctions = part('firebase functions', 'opened', () => import('firebase/functions'))
export const firebaseStorage = part('firebase storage', 'opened', () => import('firebase/storage'))
export const presenceCode = part('presence', 'opened', () => import('./presence'))
