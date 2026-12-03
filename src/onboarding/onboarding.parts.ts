// The onboarding's later code (D-458, docs/specs/loads.md).
import { part } from '../state/part'

// What the real app is busy with (busy.ts reads the views' stores): asked for when the events start with no sources of
// their own, so events.ts and its tests stand without the views.
export const busyCode = part('onboarding: busy', 'workspace', () => import('./busy'), {
  waits: { as: 'caller', says: 'nothing: it is in the workspace’s code already' },
  fails: { as: 'caller', says: 'nothing says so: the lessons’ events do not start' },
})
// Dev only: made-up releases for the what's-new flows. Declared only in dev: the app's build has no file of it.
export const sampleReleases = import.meta.env.DEV ? part('sample releases', 'opened', () => import('./releases.sample'), { waits: { as: 'caller', says: 'nothing: dev only' }, fails: { as: 'caller', says: 'nothing: dev only' } }) : null
