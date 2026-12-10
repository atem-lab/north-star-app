// The pages' code (D-458, docs/specs/loads.md; D-451): each page is its own part, so the landing loads without them.
// A page's curtain key and line are its part's: its code and then its data hold the curtain under them (`useHoldPage`).
import { part } from '../state/part'

// The workspaces page and what it brings (the data layer's Firestore, settings).
export const workspacesPage = part('workspaces page', 'after', () => import('../views/workspaces/Workspaces'), {
  waits: { as: 'curtain', key: 'workspaces', says: 'loading workspaces' },
  fails: 'throws',
})
// A workspace's code comes with it.
export const workspacePage = part('workspace', 'workspace', () => import('../views/workspace/canvas/WorkspaceLayout'), {
  waits: { as: 'curtain', key: 'workspace', says: 'opening workspace' },
  fails: 'throws',
})
// The backoffice (D-434): fetched only by whoever opens it.
export const backofficePage = part('backoffice', 'opened', () => import('../views/backoffice/Backoffice'), {
  waits: { as: 'curtain', key: 'backoffice', says: 'opening the backoffice' },
  fails: 'throws',
})
// On the emulators only: signing in as a test person and making a workspace from a seed (devFlowHooks.ts). Declared
// only in dev and in the measure's build: the app's build has no file of it.
export const flowHooks = import.meta.env.DEV || import.meta.env.VITE_LOADS === '1' ? part('flow hooks', 'opened', () => import('./devFlowHooks'), { waits: { as: 'caller', says: 'nothing: dev and the measure only' }, fails: { as: 'caller', says: 'nothing: dev and the measure only' } }) : null
