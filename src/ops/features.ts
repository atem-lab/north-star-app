// Competitor feature ops (S4, D-312; agent-actions.md §4): a competitor's features (D-164) and which of ours each
// matches: the row's own `ours`, as any list's row (D-538 phase 4 step 4.4), so several of theirs may match one of ours.
// An old comparison doc's match on the row (`competitorFeatureId`, read until the move) goes when the row's is set.
import { isMatched, matchedList } from '../model/cardTypes'
import type { Availability } from '../model/shapes'
import { DELETE, type OpCtx, type Plan, type Write } from './types'
import { a, cardIn, find, handleOf, refuse } from './util'

export type FeatureFields = { name: string; description?: string; category?: string; availability?: Availability; url?: string }

// `ours` must be one of our features.
function oursOk(ctx: OpCtx, op: string, ours: string | null | undefined) {
  if (!ours) return
  const c = cardIn(ctx, op, ours)
  if (!isMatched(c.type)) refuse(op, `ours ${c.id} is ${a(c.type)}, not a feature`, 'match it to one of our features (a feature card), or pass null')
}

// A feature always has a name: firestore.rules' items rule refuses a blank one (validItem).
function nameOk(op: string, name: unknown) {
  if (typeof name !== 'string' || !name.trim()) refuse(op, "a competitor's feature needs a name, and this one is blank", 'give it a name (a few words saying what the feature is)')
}

// An old comparison's match on a row taken off (its scores stay), so it isn't read again under the row's own.
const oldMatchOff = (ctx: OpCtx, row: string): Write[] =>
  ctx.ws.comparisons.filter((c) => c.competitorFeatureId === row).map((c) => ({ coll: 'comparisons', id: c.id, patch: { competitorFeatureId: DELETE } }))

export type CreateFeatureArgs = FeatureFields & { competitor: string; ours?: string | null; handle?: string }

export function createCompetitorFeature(ctx: OpCtx, args: CreateFeatureArgs): Plan {
  const op = 'create_competitor_feature'
  const comp = cardIn(ctx, op, args.competitor)
  if (!matchedList(comp.type)) refuse(op, `${comp.id} is ${a(comp.type)}, not a competitor`, 'add the feature to a competitor, or to a card of a type like one')
  const { competitor: _, ours, handle: __, ...fields } = args
  nameOk(op, fields.name)
  oursOk(ctx, op, ours)
  const id = ctx.newId()
  const data: Record<string, unknown> = { competitorId: comp.id, ...fields, ours: ours ?? undefined, createdAt: ctx.now, updatedAt: ctx.now }
  for (const k of Object.keys(data)) if (data[k] === undefined || data[k] === '') delete data[k]
  const writes: Write[] = [{ coll: 'competitorFeatures', id, set: data }]
  return { op, label: 'add a competitor feature', writes, ids: { [handleOf(args)]: id }, meta: { kind: 'feature' } }
}

// `fields`: `undefined`, `null` or `''` takes an optional field away (never the name). `ours`: which of our features it
// matches, `null` none (matching another of theirs to the same one of ours replaces that match).
export type UpdateFeatureArgs = { feature: string; fields?: Partial<Record<keyof FeatureFields, unknown>>; ours?: string | null }

export function updateCompetitorFeature(ctx: OpCtx, args: UpdateFeatureArgs): Plan {
  const op = 'update_competitor_feature'
  const f = find(ctx.ws.competitorFeatures, op, args.feature, 'competitor feature')
  oursOk(ctx, op, args.ours)
  if (args.fields && 'name' in args.fields) nameOk(op, args.fields.name)
  const writes: Write[] = []
  const patch: Record<string, unknown> = {}
  if (args.fields) for (const [k, v] of Object.entries(args.fields)) patch[k] = k !== 'name' && (v === undefined || v === null || v === '') ? DELETE : v
  // Its match: the row's own (as read, an old comparison's too); the old one goes with any change of it.
  const matching = args.ours !== undefined && (args.ours ?? undefined) !== f.ours
  if (matching) {
    if (args.ours || f.ours) patch.ours = args.ours || DELETE
    writes.push(...oldMatchOff(ctx, f.id))
  }
  if (Object.keys(patch).length) writes.unshift({ coll: 'competitorFeatures', id: f.id, patch: { ...patch, updatedAt: ctx.now } })
  const label = matching && !args.fields ? 'match a feature' : 'edit a competitor feature'
  return { op, label, writes, ids: {}, meta: { kind: 'feature' } }
}
