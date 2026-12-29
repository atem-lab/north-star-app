// A bundle installed in a workspace (D-538, docs/specs/founder-bundle.md §5): `bundles/{id}` there, the id the
// bundle's own. Which version it came from and who made it (so phase 5 can offer what changed since), the id each of
// its keys got here, when and by whom. Pure: the ops write it (ops/bundles.ts), firestore.rules' validInstalled holds
// its shape.
import { BUNDLE_KEYS_MAX } from './limits'
import type { UseId } from './shapes'
import { USES } from './uses'

// A bundle's id, as its file says it and as `bundles/{id}` is kept (the rules hold the same).
export const BUNDLE_ID = /^[a-z][a-z0-9-]{0,39}$/
// A bundle's version: two numbers (phase 5 offers what changed since).
export const BUNDLE_VERSION_FORM = /^\d{1,4}\.\d{1,4}$/

export type InstalledBundle = { id: string; version: string; owner: string; ids: Record<string, string>; at: number; by: string }

// Whether a doc is one: the shape the rules take.
export function isInstalled(d: Record<string, unknown>): boolean {
  const ids = d.ids
  return (
    typeof d.version === 'string' &&
    BUNDLE_VERSION_FORM.test(d.version) &&
    d.owner === 'northstar' &&
    !!ids &&
    typeof ids === 'object' &&
    !Array.isArray(ids) &&
    Object.keys(ids).length <= BUNDLE_KEYS_MAX &&
    Object.values(ids).every((v) => typeof v === 'string') &&
    typeof d.at === 'number' &&
    typeof d.by === 'string'
  )
}

// The bundles a workspace has: those recorded, and those its use cases brought before the record was written (a
// workspace from before D-538 phase 2 ticked them; nothing is moved).
export function installedOf(ws: { bundles?: readonly { id: string }[] }, uses: readonly UseId[]): Set<string> {
  return new Set([...(ws.bundles ?? []).map((b) => b.id), ...USES.filter((u) => uses.includes(u.id)).map((u) => u.bundle)])
}
