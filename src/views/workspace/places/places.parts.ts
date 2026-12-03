// The places' later code (D-458, docs/specs/loads.md).
import { part } from '../../../state/part'

// The places' store, for a task's panel: placeStore reads the threads' store, which leads back to the panel (an import
// cycle if it were imported at the start), so the panel asks for it when pressed. It is in the workspace's code already.
export const placeStoreCode = part('place store', 'workspace', () => import('./placeStore'), {
  waits: { as: 'caller', says: 'nothing: it is in the workspace’s code already' },
  fails: { as: 'caller', says: 'nothing says so: the press does nothing' },
})
