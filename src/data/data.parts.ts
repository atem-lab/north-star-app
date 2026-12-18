// The data layer's later code (D-458, docs/specs/loads.md): Firebase's Functions and Storage come the first time
// something asks for them, presence when signing out needs it (it brings the Realtime Database, which a signed-out
// landing never loads).
import { part } from '../state/part'

export const firebaseFunctions = part('firebase functions', 'opened', () => import('./backend/functions'), {
  waits: { as: 'caller', says: 'whatever asked the server: its button at work, or its line at the foot' },
  fails: { as: 'caller', says: 'what asked says why, in the server’s own words or its own' },
})
export const firebaseStorage = part('firebase storage', 'opened', () => import('./backend/storage'), {
  waits: { as: 'caller', says: 'an image’s place in its shape, soft lines for a PDF, an upload’s line at the foot' },
  fails: { as: 'caller', says: 'the file’s place says it couldn’t be read; an upload’s line stays and says why' },
})
// The ways in (D-474, D-493): fetched ahead once the landing is idle and on pointing at a way, so a press goes to
// Google's or Microsoft's page at once; at boot at once when the address holds a sign-in link or the tab is back from
// a sign-in page.
export const signInCode = part('sign-in ways', 'opened', () => import('./signInWays'), {
  waits: { as: 'caller', says: 'the way pressed at work; at boot with a link, the curtain still checking your session' },
  fails: { as: 'caller', says: 'under the ways in, in words, the way pressed ended ill' },
})
export const presenceCode = part('presence', 'opened', () => import('./presence'), {
  waits: { as: 'caller', says: 'nothing: signing out goes on once it is here (it nearly always is already)' },
  fails: { as: 'caller', says: 'signing out goes on without it (the server takes the presence away itself)' },
})
// The known embeds' addresses (D-518): only when an embed's own page couldn't be read, to name it.
export const embedAddress = part('embed addresses', 'opened', () => import('../model/embedAddress'), {
  waits: { as: 'caller', says: 'the pasted link’s line at the foot' },
  fails: { as: 'caller', says: 'that line says the link couldn’t be added' },
})
