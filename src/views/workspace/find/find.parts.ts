// The finder's later code (D-458, docs/specs/loads.md).
import { part } from '../../../state/part'

// The finder's window (D-495): its list, its preview and a note's demo. Fetched the first time ⌘F or the compass opens
// it, asked for ahead when the pointer comes to the compass; what it looks through (the index) is the workspace's.
export const findWindow = part('finder: the window', 'opened', () => import('./FindModal'), {
  waits: { as: 'caller', says: 'the compass works until the window is here' },
  fails: { as: 'caller', says: 'the finder closes, and a line at the foot says it didn’t open' },
})
