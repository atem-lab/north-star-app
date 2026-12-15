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
// The `?` guide's book (Guide.tsx): fetched the first time `?` is pressed, asked for ahead when the pointer comes to
// the side nav's `?`; its state (who, open, the dot) is guideState.ts, in the workspace's code.
export const guideBook = part('onboarding: the guide', 'opened', () => import('./Guide'), {
  waits: { as: 'caller', says: 'the `?` opens it once it is here' },
  fails: { as: 'caller', says: 'a line at the foot says it didn’t open; `?` again asks again' },
})
// The lesson player docked at the top right (Pages.tsx, D-495): fetched when `watch` is first pressed, asked for ahead
// as soon as a lesson chip shows (LessonChip), so it is nearly always here by the press.
export const lessonPlayer = part('onboarding: the player', 'opened', () => import('./Pages'), {
  waits: { as: 'caller', says: 'the lesson opens at the top right once it is here' },
  fails: { as: 'caller', says: 'the lesson waits again, and a line at the foot says it didn’t open' },
})
