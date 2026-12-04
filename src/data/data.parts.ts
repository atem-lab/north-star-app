// The data layer's later code (D-458, docs/specs/loads.md): Firebase's Functions and Storage come the first time
// something asks for them, presence when signing out needs it (it brings the Realtime Database, which a signed-out
// landing never loads).
import { part } from '../state/part'

export const firebaseFunctions = part('firebase functions', 'opened', () => import('firebase/functions'), {
  waits: { as: 'caller', says: 'whatever asked the server: its button at work, or its line at the foot' },
  fails: { as: 'caller', says: 'what asked says why, in the server’s own words or its own' },
})
export const firebaseStorage = part('firebase storage', 'opened', () => import('firebase/storage'), {
  waits: { as: 'caller', says: 'an image’s place in its shape, soft lines for a PDF, an upload’s line at the foot' },
  fails: { as: 'caller', says: 'the file’s place says it couldn’t be read; an upload’s line stays and says why' },
})
export const presenceCode = part('presence', 'opened', () => import('./presence'), {
  waits: { as: 'caller', says: 'nothing: signing out goes on once it is here (it nearly always is already)' },
  fails: { as: 'caller', says: 'signing out goes on without it (the server takes the presence away itself)' },
})
