// What a workspace is for, changed (D-530, docs/specs/bundles.md §3): its use cases set, one undo step. A use case
// ticked brings its bundle's types in as the workspace's own (bringTypes: a name already here is that type); one
// unticked takes that bundle's types with no cards away, with the other types' links to them, and says the ones with
// cards, which stay. Founder's six are code: ticked or not, nothing is written for them (model/uses.ts shows them).
// Apart from the ops every card write loads: only the card types window and a new workspace need it.
import { PACK_TYPES } from '../model/packs/more'
import type { PackId } from '../model/packs'
import { ownTypeDef } from '../model/ownTypes'
import { USES } from '../model/uses'
import type { UseId } from '../model/shapes'
import { shownSix } from '../model/cardTypes'
import { bringTypes, sameHere } from './bringTypes'
import { linksWithout } from './typeLinks'
import { DELETE, type OpCtx, type Plan, type Write } from './types'

const OP = 'set_use_cases'
const bundleOf = (u: UseId) => USES.find((x) => x.id === u)!.bundle

// What stays of a bundle unticked: a type of it that cards are of, and how many.
export type Stays = { name: string; cards: number }[]

export function setUses(ctx: OpCtx, args: { from: readonly UseId[]; to: readonly UseId[] }): { plan: Plan; stays: Stays } {
  const to = USES.map((u) => u.id).filter((id) => args.to.includes(id))
  const added = to.filter((u) => !args.from.includes(u)).map(bundleOf).filter((b): b is PackId => b !== 'founder')
  const dropped = args.from.filter((u) => !to.includes(u)).map(bundleOf).filter((b): b is PackId => b !== 'founder')
  const mine = ctx.ws.cardTypes ?? []
  const writes: Write[] = [{ coll: 'workspace', id: ctx.ws.wid, patch: { uses: to } }]
  // Brought: each bundle's types not here by name yet, its links kept to those here.
  const offered = added.flatMap((b) => PACK_TYPES[b])
  const here = [...shownSix(), ...mine.map(ownTypeDef)]
  const fresh = offered.filter((d) => !sameHere(d, here))
  if (fresh.length) writes.push(...bringTypes(ctx, fresh, offered).writes)
  // Taken away: the dropped bundles' types with no cards; the links to them from the types that stay go with them.
  const stays: Stays = []
  const gone = new Set<string>()
  for (const t of mine) {
    if (!t.bundle || !dropped.includes(t.bundle as PackId)) continue
    const n = ctx.ws.cards.filter((c) => c.type === t.id).length
    if (n) stays.push({ name: t.name, cards: n })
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
  const said = to.length ? to.map((u) => USES.find((x) => x.id === u)!.name.toLowerCase()).join(', ') : 'nothing ticked'
  return { plan: { op: OP, label: `what this workspace is for: ${said}`, writes, ids: {}, meta: { kind: 'card type' } }, stays }
}
