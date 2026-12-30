// Installing and taking out a bundle (D-538 phase 2 step 2, docs/specs/founder-bundle.md §4–§5), one undo step each.
// Installed: its types come in as the workspace's own (bringTypes: a name already here is that type, its links kept to
// those here), and `bundles/{id}` records the version it came from and the id each of its keys got. Taken out: its
// types with no cards go, with the other types' links to them; those with cards stay and are said. The use case it
// is ticks or unticks with it, while use cases are still what shows the six (model/uses.ts; step 5 folds them in).
// Apart from the ops every card write loads: only Bundles' place and a new workspace need it.
import { NORTH_STAR_BUNDLES } from '../bundles'
import { typeDocsOf, type BundleData } from '../bundles/format'
import { installedOf } from '../model/installed'
import { ownTypeDef } from '../model/ownTypes'
import { sixDocs } from '../model/packs/founder'
import { cleanCardType } from '../model/clean'
import type { UseId } from '../model/shapes'
import { USES, usesOf } from '../model/uses'
import { brought } from './bringTypes'
import { linksWithout } from './typeLinks'
import { DELETE, type OpCtx, type Plan, type Write } from './types'
import { refuse } from './util'

const INSTALL = 'install_bundle'
const REMOVE = 'remove_bundle'

// What stays of a bundle taken out: a type of it that cards are of, and how many.
export type Stays = { name: string; cards: number }[]

export const bundleNamed = (op: string, id: string): BundleData => NORTH_STAR_BUNDLES.find((b) => b.id === id) ?? refuse(op, `there is no bundle ${id}`, `pick one of ${NORTH_STAR_BUNDLES.map((b) => b.id).join(', ')}`)

// The app's six a bundle is (Test an idea's, D-538 phase 4 step 4.3), written as its file has them where the
// workspace hasn't them yet: from then on the workspace's are read (a new workspace's too, data/startWith.ts).
export function appTypeWrites(had: readonly { id: string }[], bundles: readonly BundleData[], now: number, uid: string): Write[] {
  const here = new Set(had.map((t) => t.id))
  return bundles.flatMap((b) =>
    sixDocs()
      .filter((d) => b.app?.includes(d.id) && !here.has(d.id))
      .flatMap((d): Write[] => {
        const doc = cleanCardType({ ...d, bundle: b.id }, now)
        return doc ? [{ coll: 'cardTypes', id: d.id, set: { ...doc, createdBy: uid } }] : []
      }),
  )
}

// The writes that bring bundles in: their types (all at once, so one may link to another's), a record each.
function installWrites(ctx: OpCtx, bundles: readonly BundleData[]): { writes: Write[]; made: string[] } {
  const offered = bundles.flatMap(typeDocsOf)
  const { plan, ids } = brought(ctx, offered, offered)
  const records = bundles.map(
    (b): Write => ({
      coll: 'bundles',
      id: b.id,
      set: {
        version: b.version,
        owner: b.owner,
        ids: Object.fromEntries([...b.types.map((t) => [t.key, ids.get(typeDocsOf({ id: b.id, types: [t] })[0].id)!] as const), ...(b.app ?? []).map((k) => [k, k] as const)]),
        at: ctx.now,
        by: ctx.actor.uid,
      },
    }),
  )
  const six = appTypeWrites(ctx.ws.cardTypes ?? [], bundles, ctx.now, ctx.actor.uid)
  return { writes: [...plan.writes, ...six, ...records], made: [...(plan.made ?? []), ...bundles.map((b) => b.id)] }
}

// The writes that take bundles out: their record, their types with no cards and the links to those.
function removeWrites(ctx: OpCtx, ids: readonly string[]): { writes: Write[]; stays: Stays } {
  const mine = ctx.ws.cardTypes ?? []
  const writes: Write[] = (ctx.ws.bundles ?? []).filter((b) => ids.includes(b.id)).map((b) => ({ coll: 'bundles', id: b.id, del: true }))
  const stays: Stays = []
  const gone = new Set<string>()
  for (const t of mine) {
    if (!t.bundle || !ids.includes(t.bundle)) continue
    const n = ctx.ws.cards.filter((c) => c.type === t.id).length
    if (n) stays.push({ name: ownTypeDef(t).name, cards: n })
    else gone.add(t.id)
  }
  let left = mine.filter((t) => !gone.has(t.id))
  for (const id of gone) {
    writes.push({ coll: 'cardTypes', id, del: true })
    const changed = linksWithout(left, id)
    left = left.map((t) => {
      const c = changed.find((x) => x.id === t.id)
      return c ? { ...t, links: c.links } : t
    })
  }
  for (const t of left) {
    const was = mine.find((m) => m.id === t.id)!
    if (was.links !== t.links) writes.push({ coll: 'cardTypes', id: t.id, patch: { links: t.links?.length ? t.links : DELETE, updatedAt: ctx.now } })
  }
  return { writes, stays }
}

// The use cases with these bundles' ticked or unticked, in the list's order.
function usesWith(ctx: OpCtx, add: readonly string[], drop: readonly string[]): UseId[] {
  const now = usesOf(ctx.ws.workspace)
  const on = (u: UseId) => (add.includes(USES.find((x) => x.id === u)!.bundle) || now.includes(u)) && !drop.includes(USES.find((x) => x.id === u)!.bundle)
  return USES.map((u) => u.id).filter(on)
}
const usesPatch = (ctx: OpCtx, to: UseId[]): Write[] => {
  const was = usesOf(ctx.ws.workspace)
  return was.length === to.length && was.every((u, i) => u === to[i]) ? [] : [{ coll: 'workspace', id: ctx.ws.wid, patch: { uses: to } }]
}

export function installBundle(ctx: OpCtx, args: { bundle: string }): Plan {
  const b = bundleNamed(INSTALL, args.bundle)
  if (installedOf(ctx.ws, usesOf(ctx.ws.workspace)).has(b.id)) refuse(INSTALL, `${b.name} is already here`, 'its types are in this workspace')
  const { writes, made } = installWrites(ctx, [b])
  return { op: INSTALL, label: `add the bundle ${b.name}`, writes: [...writes, ...usesPatch(ctx, usesWith(ctx, [b.id], []))], ids: {}, made, meta: { kind: 'bundle' } }
}

export function removeBundle(ctx: OpCtx, args: { bundle: string }): { plan: Plan; stays: Stays } {
  const b = bundleNamed(REMOVE, args.bundle)
  if (!installedOf(ctx.ws, usesOf(ctx.ws.workspace)).has(b.id)) refuse(REMOVE, `${b.name} isn't here`, 'nothing to take out')
  const { writes, stays } = removeWrites(ctx, [b.id])
  return { plan: { op: REMOVE, label: `take out the bundle ${b.name}`, writes: [...writes, ...usesPatch(ctx, usesWith(ctx, [], [b.id]))], ids: {}, meta: { kind: 'bundle' } }, stays }
}

// Use cases set at once (D-530's ticks, the new workspace's tile): the bundles of those ticked installed, of those
// unticked taken out, one step.
export function setUses(ctx: OpCtx, args: { from: readonly UseId[]; to: readonly UseId[] }): { plan: Plan; stays: Stays } {
  const to = USES.map((u) => u.id).filter((id) => args.to.includes(id))
  const bundleOf = (u: UseId) => USES.find((x) => x.id === u)!.bundle
  const recorded = new Set((ctx.ws.bundles ?? []).map((r) => r.id))
  const added = to.filter((u) => !args.from.includes(u)).map(bundleOf).filter((b) => !recorded.has(b))
  const dropped = args.from.filter((u) => !to.includes(u)).map(bundleOf)
  const out = removeWrites(ctx, dropped)
  const into = added.length ? installWrites(ctx, added.map((b) => bundleNamed('set_use_cases', b))) : { writes: [], made: [] }
  const said = to.length ? to.map((u) => USES.find((x) => x.id === u)!.name.toLowerCase()).join(', ') : 'nothing ticked'
  const writes: Write[] = [{ coll: 'workspace', id: ctx.ws.wid, patch: { uses: to } }, ...out.writes, ...into.writes]
  return { plan: { op: 'set_use_cases', label: `what this workspace is for: ${said}`, writes, ids: {}, made: into.made, meta: { kind: 'card type' } }, stays: out.stays }
}
