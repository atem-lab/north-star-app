// What the app starts before its first render, in order, in one place (main.tsx calls it once). Nothing here starts when
// imported: the settings' stores, Firebase and the pages' parts each wait to be started.
import { startFirebase } from '../data/firebase'
import { startAuth } from '../data/auth'
import { moveOldKeys } from '../state/local'
import { startPrefs } from '../state/startPrefs'
import { fetchSignedInAhead } from './chunks'

export function boot() {
  // 0. What an older version kept under another name, moved to its name now (state/local.ts' KEY), before anything reads.
  moveOldKeys()
  // 1. The browser's settings onto <html> (the first paint already has them: index.html), then following the OS.
  startPrefs()
  // 2. Firebase's app and sign-in (D-451); Firestore and the Realtime Database come with the first signed-in page
  //    (data/store.ts, made when its code arrives, after this).
  startFirebase()
  //    Who is signed in: one listener for the whole app (C1).
  startAuth()
  // 3. The workspaces page's code, at once if someone was signed in here last time.
  fetchSignedInAhead()
}
