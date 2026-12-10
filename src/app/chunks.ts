// When the pages' code is asked for ahead of its moment (D-451, D-458): the parts themselves are in app.parts.ts.
import { whenIdle } from '../state/part'
import { useCurtain } from '../state/curtain'
import { KEY, keepLocal, readLocal } from '../state/local'
import { workspacePage, workspacesPage } from './app.parts'

// Whoever was signed in here last time most likely still is: the workspaces page's code is asked for as the app
// starts, beside the session check and not after it. Only a mark that someone was, never who.
const SIGNED_IN = KEY.signedIn
export const rememberSignedIn = (is: boolean) => void keepLocal(SIGNED_IN, is ? '1' : null)
export function fetchSignedInAhead() {
  if (readLocal(SIGNED_IN)) workspacesPage.ahead()
}

// Fetched once this page shows and nothing else is going on, so opening a workspace doesn't wait for it. Not before:
// on a slow connection it would share the line with the code the page itself is still waiting for (measured: D-458).
// Gives back what lets go, for an effect's cleanup: signed out or gone before the page showed, nothing is fetched.
export function fetchWorkspaceAhead(): () => void {
  const go = () => whenIdle(workspacePage.ahead)
  if (useCurtain.getState().revealed) {
    go()
    return () => {}
  }
  const off = useCurtain.subscribe((s) => {
    if (!s.revealed) return
    off()
    go()
  })
  return off
}
