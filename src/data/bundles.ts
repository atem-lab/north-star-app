// A bundle installed and taken out, written (D-538 phase 2, ops/bundles.ts): one undo step each. Bundles' place
// (views/workspace/bundles) is the only caller; its part brings this with it.
import { runUiWith, settledWrite } from '../ops/firestore'
import { installBundle, removeBundle, type Stays } from '../ops/bundles'

// Resolves true once it's written, false when it was refused (said in the toast).
export function addBundle(wid: string, bundle: string): Promise<boolean> {
  return settledWrite(
    runUiWith<boolean>(wid, 'add the bundle', (ctx) => ({ plans: [installBundle(ctx, { bundle })], value: true }), false),
    false,
  )
}

// Resolves with what stayed of it (its types with cards), null when nothing was written.
export function takeOutBundle(wid: string, bundle: string): Promise<Stays | null> {
  return settledWrite(
    runUiWith<Stays | null>(wid, 'take out the bundle', (ctx) => {
      const { plan, stays } = removeBundle(ctx, { bundle })
      return { plans: [plan], value: stays }
    }, null),
    null,
  )
}
