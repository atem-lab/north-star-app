// What a change leaves half done about a workspace's own card types, told to the model with the change's result: a type
// others are tagged `for` that isn't marked as one, and a table of every card of a type listed by hand. Both work as they
// are, so nothing is refused; the person isn't told. Run with the workspace's types known (change.ts' describeResult).
import type { AnyType } from '../model/cards'
import { typeDef } from '../model/cardTypes'
import { FOR } from '../model/edges'
import { isOwnTypeId } from '../model/ownTypes'
import type { TableSetup } from '../model/table'
import type { ChangeItem } from './changeset'
import type { AgentWs } from './contract'
import type { Ids } from './read'
import { q } from './read/text'

// A list by hand shorter than this is a pick, not a type's every card.
const WHOLE_TYPE_MIN = 3

export function typeHints(ws: AgentWs, ids: Ids, added: ChangeItem[]): string[] {
  const touched = new Set(added.flatMap((i) => i.ids))
  const out: string[] = []
  const def = (id: string) => typeDef(id as AnyType)
  // Like nothing yet, and others are for it: by a link drawn, or by a type now said to link so.
  const aimed = new Set<string>()
  for (const e of ws.edges) if (touched.has(e.id) && e.kind === FOR) aimed.add(ws.cards.find((c) => c.id === e.toId)?.type ?? '')
  for (const t of ws.cardTypes ?? []) if (touched.has(t.id)) for (const l of t.links ?? []) if (l.kind === FOR) aimed.add(l.to)
  for (const id of aimed) {
    if (!isOwnTypeId(id) || def(id).role) continue
    out.push(`Note: cards are \`for\` ${q(def(id).name, 30)}, but ${id} isn't like a customer, so the FOR filter doesn't list its cards. If others are for it as they are for a customer, add update_card_type { type: '${id}', role: 'who' }.`)
  }
  for (const p of ws.pieces) {
    const t = touched.has(p.id) && p.kind === 'table' ? (p.table as TableSetup | undefined) : undefined
    const rows = t?.manual ? t.rows.items : []
    if (rows.length < WHOLE_TYPE_MIN || rows.some((r) => !r.cardId)) continue
    const here = new Set(rows.map((r) => r.cardId))
    const type = ws.cards.find((c) => here.has(c.id))?.type
    const all = ws.cards.filter((c) => c.type === type)
    if (!type || all.length !== here.size || all.some((c) => !here.has(c.id))) continue
    out.push(`Note: ${ids.short('piece', p.id)} lists every ${typeDef(type).name} by hand: one made later won't be in it. Unless the person picked these cards, make it by a rule instead: rules: [{ field: 'type', values: ['${type}'] }], no cards and no manual.`)
  }
  return out
}
