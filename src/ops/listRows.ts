// A workspace's own type's list inside its card (D-499 phase 4.2, docs/specs/card-types.md §3.3): rows kept in `items`
// (`list: 'rows'`), each a name and its list's fields by key in `values`. `create_list_row` and `update_list_row`
// here; a row is deleted by `delete` (cards.ts' deleteThings), and with its card. Pure: no Firebase.
import { findType, type CardTypeDef } from '../model/cardTypes'
import { OWN_LIST, ROW_NAME } from '../model/ownTypes'
import { OWN_LIST_ROWS_MAX, TITLE_MAX } from '../model/limits'
import { kept } from '../model/words'
import { isDelete, type OpCtx, type Plan } from './types'
import { cardIn, handleOf, refuse } from './util'
import { ownValues } from './cardTypes'

const MAKE = 'create_list_row'
const CHANGE = 'update_list_row'

// The card's type's list, or a refusal saying why there is none.
function listOfCard(ctx: OpCtx, op: string, cardId: unknown) {
  const card = cardIn(ctx, op, cardId)
  const t = findType(card.type) as CardTypeDef | undefined
  const list = t?.lists.find((l) => l.key === OWN_LIST)
  if (!t || !list) refuse(op, `${card.title || card.id} has no list inside`, t && !t.fixed ? `switch on a list for ${t.name} first (update_card_type list)` : "only a workspace's own types keep a list this way; a competitor's features are create_competitor_feature")
  return { card, t, list }
}

// A row's name: on one line, never blank (firestore.rules' items rule refuses a blank one).
function nameOf(op: string, v: unknown, one: string): string {
  const name = kept(v, TITLE_MAX)
  if (!name) refuse(op, `a ${one} needs a name`, `name it in a few words, as it reads in the list`)
  return name
}

export type CreateListRowArgs = { card: string; name: string; values?: Record<string, unknown>; handle?: string }

export function createListRow(ctx: OpCtx, args: CreateListRowArgs): Plan {
  const { card, list } = listOfCard(ctx, MAKE, args.card)
  const name = nameOf(MAKE, args.name, list.one)
  const held = (ctx.ws.listRows ?? []).filter((r) => r.cardId === card.id).length
  if (held >= OWN_LIST_ROWS_MAX) refuse(MAKE, `a card's list holds at most ${OWN_LIST_ROWS_MAX} ${list.many}`, 'take some away first')
  const given = Object.fromEntries(Object.entries(ownValues(MAKE, { name: list.one, fields: list.fields ?? [] }, args.values ?? {})).filter(([, v]) => !isDelete(v)))
  const id = ctx.newId()
  return {
    op: MAKE,
    label: `add ${list.one} ${name}`,
    writes: [{ coll: 'items', id, set: { cardId: card.id, list: OWN_LIST, values: { ...given, [ROW_NAME]: name }, createdAt: ctx.now, updatedAt: ctx.now } }],
    ids: { [handleOf(args)]: id },
    meta: { kind: 'row' },
  }
}

export type UpdateListRowArgs = { row: string; name?: string; values?: Record<string, unknown> }

// Its name, and each field by its own path (`values.<key>`, DELETE for one cleared), so two people changing two fields of
// one row both keep theirs.
export function updateListRow(ctx: OpCtx, args: UpdateListRowArgs): Plan {
  const row = (ctx.ws.listRows ?? []).find((r) => r.id === args.row)
  if (!row) refuse(CHANGE, `there is no row ${String(args.row)}`, 'use the id of a row in a card\'s list')
  const { list } = listOfCard(ctx, CHANGE, row.cardId)
  const patch: Record<string, unknown> = {}
  if (args.name !== undefined) patch[`values.${ROW_NAME}`] = nameOf(CHANGE, args.name, list.one)
  for (const [k, v] of Object.entries(ownValues(CHANGE, { name: list.one, fields: list.fields ?? [] }, args.values ?? {}))) patch[`values.${k}`] = v
  const name = String(patch[`values.${ROW_NAME}`] ?? row.values[ROW_NAME] ?? '')
  return { op: CHANGE, label: `edit ${list.one} ${name}`, writes: Object.keys(patch).length ? [{ coll: 'items', id: row.id, patch: { ...patch, updatedAt: ctx.now } }] : [], ids: {}, meta: { kind: 'row' } }
}
