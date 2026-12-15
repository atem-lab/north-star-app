// The backend's auth port (REFACTOR-PLAN D15, docs/specs/demo-seam.md): the only way the app reaches `firebase/auth`. Every
// name the app uses, and no other; its types are the SDK's. Answered by Firebase itself here; Firebase in memory is the
// other adapter (src/memory/), chosen by the page.
export {
  GoogleAuthProvider, OAuthProvider, connectAuthEmulator, getAuth, getRedirectResult, isSignInWithEmailLink,
  linkWithPopup, onAuthStateChanged, reauthenticateWithPopup, sendEmailVerification, sendSignInLinkToEmail,
  signInWithCredential, signInWithEmailLink, signInWithPopup, signInWithRedirect, signOut,
} from 'firebase/auth'
export type {
  Auth, AuthProvider, User,
} from 'firebase/auth'
