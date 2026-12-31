// Test an idea's six written into a workspace (D-538 phase 4 step 4.3): apart from ops/bundles.ts, so a new
// workspace's start (data/startWith.ts, the workspaces page's `packs` part) brings only this.
import type { BundleData } from '../bundles/format'
import { cleanCardType } from '../model/clean'
import { sixDocs, sixOf } from '../model/packs/founder'
import type { Write } from './types'

// The app's six a bundle is (Test an idea's, D-538 phase 4 step 4.3), written as its file has them where the
// workspace hasn't them yet: from then on the workspace's are read (a new workspace's too, data/startWith.ts).
export function appTypeWrites(had: readonly { id: string }[], bundles: readonly BundleData[], now: number, uid: string): Write[] {
  const here = new Set(had.map((t) => t.id))
  return bundles.flatMap((b) =>
    sixDocs()
      .filter((d) => sixOf(b.id).includes(d.id) && !here.has(d.id))
      .flatMap((d): Write[] => {
        const doc = cleanCardType({ ...d, bundle: b.id }, now)
        return doc ? [{ coll: 'cardTypes', id: d.id, set: { ...doc, createdBy: uid } }] : []
      }),
  )
}
