// The pages' code (D-458, docs/specs/loads.md; D-451): each page is its own part, so the landing loads without them.
import { part } from '../state/part'

// The workspaces page and what it brings (the data layer's Firestore, settings).
export const workspacesPage = part('workspaces page', 'after', () => import('../views/workspaces/Workspaces'), {
  waits: { as: 'curtain', key: 'workspaces-code', says: 'loading workspaces' },
  fails: 'throws',
})
// A workspace's code comes with it.
export const workspacePage = part('workspace', 'workspace', () => import('../views/workspace/canvas/WorkspaceLayout'), {
  waits: { as: 'curtain', key: 'workspace-code', says: 'opening workspace' },
  fails: 'throws',
})
// The backoffice (D-434): fetched only by whoever opens it.
export const backofficePage = part('backoffice', 'opened', () => import('../views/backoffice/Backoffice'), {
  waits: { as: 'curtain', key: 'backoffice-code', says: 'opening the backoffice' },
  fails: 'throws',
})
// On the emulators only: signing in as a test person and making a workspace from a seed (devFlowHooks.ts). Declared
// only in dev and in the measure's build: the app's build has no file of it.
export const flowHooks = import.meta.env.DEV || import.meta.env.VITE_LOADS === '1' ? part('flow hooks', 'opened', () => import('./devFlowHooks'), { waits: { as: 'caller', says: 'nothing: dev and the measure only' }, fails: { as: 'caller', says: 'nothing: dev and the measure only' } }) : null
