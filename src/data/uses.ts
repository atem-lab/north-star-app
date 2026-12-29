// What a workspace is for, written (D-530, docs/specs/bundles.md §3). Apart from myTypes.ts so the workspaces page's
// `packs` part doesn't carry the op.
import { runUiWith, settledWrite } from '../ops/firestore'
import { setUses, type Stays } from '../ops/bundles'
import type { UseId } from '../model/shapes'

// What a workspace is for, changed (D-530): its use cases, the types they bring in and take away, one undo step;
// resolves with what stayed of a bundle unticked (its types with cards), null when nothing was written.
export function changeUses(wid: string, from: readonly UseId[], to: readonly UseId[]): Promise<Stays | null> {
  return settledWrite(
    runUiWith<Stays | null>(wid, 'change what this workspace is for', (ctx) => {
      const { plan, stays } = setUses(ctx, { from, to })
      return { plans: [plan], value: stays }
    }, null),
    null,
  )
}
