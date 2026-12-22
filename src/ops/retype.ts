// A card given another type (D-499 phase 3, step 3.5; docs/specs/card-types.md §5.3), apart from ops/cardTypes.ts,
// which every card write imports: this comes only with the agent and the card panel. Pure: no Firebase.
import { retype } from '../model/retype'
import { isOwnTypeId } from '../model/ownTypes'
import type { OpCtx, Plan, Write } from './types'
import { refuse, titleField } from './util'
import { rowsGone } from './lens'

const RETYPE = 'change_card_type'

// A card's type changed (§5.3, step 3.5; model/retype.ts says what carries over): the same card, its id, plane, place,
// links and tasks kept; its fields carried over by label, the rest written into its notes; its links, places, tasks and
// evidence told its new type (evidence a type that isn't tested can't hold goes into the notes). Written as the old
// doc deleted and the new one set, which a workspace keeping every card in `cards` writes as one doc. One undo step.
export function changeCardType(ctx: OpCtx, args: { card: string; to: string }): Plan {
  const r = retype(ctx.ws, args.card, args.to)
  if (!r.ok) refuse(RETYPE, r.why, r.fix)
  const card = ctx.ws.cards.find((c) => c.id === args.card)!
  const { from, to } = r
  const now = ctx.now
  const fields = isOwnTypeId(to.id) ? { type: to.id, ...(Object.keys(r.values).length ? { values: r.values } : {}) } : r.values
  const set = {
    [titleField(to.id)]: card.title,
    pieceId: card.pieceId,
    x: card.x,
    y: card.y,
    ...(card.tags?.length && to.abilities.tags ? { tags: card.tags } : {}),
    ...(card.folded ? { folded: true } : {}),
    // A holder made another holder (a package a release): its members and its frame's size go with it.
    ...(to.abilities.holds && Array.isArray(card.memberIds) ? { memberIds: card.memberIds } : {}),
    ...(to.abilities.holds && typeof card.w === 'number' && typeof card.h === 'number' ? { w: card.w, h: card.h } : {}),
    ...(r.notes ? { [to.notesKey]: r.notes } : {}),
    ...fields,
    createdAt: card.createdAt ?? now,
    updatedAt: now,
  }
  const writes: Write[] = [
    { coll: from.collection as Write['coll'], id: card.id, del: true },
    { coll: to.collection as Write['coll'], id: card.id, set },
    ...ctx.ws.edges.flatMap((e): Write[] =>
      e.fromId === card.id || e.toId === card.id ? [{ coll: 'edges', id: e.id, patch: { ...(e.fromId === card.id ? { fromType: to.id } : {}), ...(e.toId === card.id ? { toType: to.id } : {}) } }] : [],
    ),
    ...ctx.ws.places.filter((p) => p.cardId === card.id).map((p): Write => ({ coll: 'places', id: p.id, patch: { type: to.id } })),
    ...ctx.ws.tasks.filter((t) => t.cardId === card.id && t.cardType).map((t): Write => ({ coll: 'tasks', id: t.id, patch: { cardType: to.id, updatedAt: now } })),
    ...ctx.ws.evidence
      .filter((e) => e.nodeId === card.id)
      .map((e): Write => (r.evidence.into === 'follows' ? { coll: 'evidence', id: e.id, patch: { nodeType: to.id, updatedAt: now } } : { coll: 'evidence', id: e.id, del: true })),
    // Its list's rows, written into its notes (phase 4.3), and what matrices scored them.
    ...rowsGone(ctx, r.rows.map((id) => ({ id, cardId: card.id }))),
  ]
  return { op: RETYPE, label: `make ${card.title || 'a card'} a ${to.name}`, writes, ids: {}, meta: { kind: 'card', ids: [card.id] } }
}
