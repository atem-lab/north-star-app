// The backend's functions port (REFACTOR-PLAN D15, docs/specs/demo-seam.md): the only way the app reaches `firebase/functions`. Every
// name the app uses, and no other; its types are the SDK's. Answered by Firebase itself here; Firebase in memory is the
// other adapter (src/memory/), chosen by the page.
export {
  connectFunctionsEmulator, getFunctions, httpsCallable,
} from 'firebase/functions'
export type {
  Functions,
} from 'firebase/functions'
