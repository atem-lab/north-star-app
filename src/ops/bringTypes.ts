import { countsOf } from '../model/counts'
// Card types brought into a workspace from somewhere else (D-522, card-types.md §9 phase 9): a pack, the person's own
// library, another workspace. Each becomes a type of this workspace's own, whole (its fields, list, abilities), one undo
// step for all of them; what it was brought from is never touched, nor follows. A name already here is that type, not a
// second one: what's brought links to the one here. `there`: every type of the place they come from, so a link to one
// that isn't brought, but is here by name, is kept. A link to a type neither here nor brought is left out.
// Apart from ops/cardTypes.ts, which every card write loads: only Bundles' place and a new workspace need this.
import { ownOnly } from '../model/packs/founder'
import { typesInOrder } from '../model/cardTypes'
import { cleanCardType } from '../model/clean'
import { OWN_TYPES_MAX } from '../model/limits'
import { ownTypeDef, typeIdFor, type CardTypeDoc } from '../model/ownTypes'
import { norm, plural } from '../model/words'
import type { OpCtx, Plan, Write } from './types'
import { refuse } from './util'

const OP = 'bring_card_types'

// The type here that one goes by the name of (one or many, as create_card_type asks), if any.
function sameHere(d: CardTypeDoc, here: readonly { id: string; name: string; plural: string }[]) {
  const def = ownTypeDef(d)
  const names = [norm(def.name), norm(def.plural)]
  return here.find((t) => names.includes(norm(t.name)) || names.includes(norm(t.plural)))
}

export function bringTypes(ctx: Pick<OpCtx, 'now' | 'actor'> & { ws: Pick<OpCtx['ws'], 'cardTypes'> }, given: readonly CardTypeDoc[], there: readonly CardTypeDoc[] = given): Plan {
  const { plan, fresh } = brought(ctx, given, there)
  if (!fresh) refuse(OP, 'those card types are already here', 'use the ones in this workspace')
  return plan
}

// The same, and where each type went: its id there → its id here, a new one or the one here by its name (a bundle
// installed records them, ops/bundles.ts). Nothing new is no refusal here: `fresh` says how many came.
export function brought(ctx: Pick<OpCtx, 'now' | 'actor'> & { ws: Pick<OpCtx['ws'], 'cardTypes'> }, given: readonly CardTypeDoc[], there: readonly CardTypeDoc[] = given): { plan: Plan; ids: Map<string, string>; fresh: number } {
  const mine = ownOnly(ctx.ws.cardTypes ?? [])
  const here: { id: string; name: string; plural: string }[] = [...typesInOrder(), ...mine.map(ownTypeDef)]
  const taken = mine.map((t) => t.id)
  // Where each brought type went: its id there → its id here.
  const now = new Map<string, string>()
  const fresh: { id: string; doc: NonNullable<ReturnType<typeof cleanCardType>> }[] = []
  for (const d of given) {
    const doc = cleanCardType(d, ctx.now)
    if (!doc || now.has(d.id)) continue
    const same = sameHere(d, here)
    if (same) {
      now.set(d.id, same.id)
      continue
    }
    const id = typeIdFor(doc.name!, taken)
    taken.push(id)
    now.set(d.id, id)
    const def = ownTypeDef({ ...doc, id } as CardTypeDoc)
    here.push({ id, name: def.name, plural: def.plural })
    fresh.push({ id, doc })
  }
  if (mine.length + fresh.length > OWN_TYPES_MAX) refuse(OP, `a workspace holds at most ${OWN_TYPES_MAX} card types of its own`, 'bring fewer, or delete one first')
  // Not brought, but its name is here.
  for (const d of there) {
    const same = now.has(d.id) ? undefined : sameHere(d, here)
    if (same) now.set(d.id, same.id)
  }
  const six = new Set(typesInOrder().map((t) => t.id as string))
  const writes: Write[] = fresh.map(({ id, doc }, i) => {
    const seen = new Set<string>([id])
    const links = (doc.links ?? []).flatMap((l) => {
      const to = now.get(l.to) ?? (six.has(l.to) ? l.to : undefined)
      if (!to || seen.has(to)) return []
      seen.add(to)
      return [{ ...l, to }]
    })
    // What it counts follows the types as links do (D-536); one counting a type that didn't come goes.
    const counts = countsOf(doc.counts).flatMap((c) => {
      if (!c.of) return [c]
      const of = now.get(c.of) ?? (six.has(c.of) ? c.of : undefined)
      return of ? [{ ...c, of }] : []
    })
    const { links: _links, counts: _counts, createdAt: _at, ...rest } = doc
    // A moment apart, so they keep the order they were in.
    return { coll: 'cardTypes', id, set: { ...rest, ...(links.length ? { links } : {}), ...(counts.length ? { counts } : {}), createdAt: ctx.now + i, createdBy: ctx.actor.uid } }
  })
  const plan: Plan = { op: OP, label: fresh.length === 1 ? `bring in the card type ${fresh[0].doc.name}` : `bring in ${plural(fresh.length, 'card type')}`, writes, ids: {}, made: fresh.map((f) => f.id), meta: { kind: 'card type' } }
  return { plan, ids: now, fresh: fresh.length }
}
