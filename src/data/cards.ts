// Cards on a plane (D-187): the Founder pack's six and a workspace's own types (D-499, D-502), at home on one plane
// (`pieceId`) at x/y in that plane's px (its top-left corner); other planes it's on keep its spot there in `places`
// (D-281, places.ts). Every card is kept in `cards`, its type's fields in `values` (D-499 phase 2, card-types.md
// step 2.8).
import { a } from '../model/words'
import { typeWord } from '../model/cardTypes'
import { cardBoxOf } from '../model/cards'
import { collection, doc } from './backend/firestore'
import { db } from './store'
import { discardNew } from './history'
import type { Edge } from './edges'
import { forgetRecent, present, runUi as runUiRaw, runUiWith, settledWrite, startUiWith } from '../ops/firestore'
import { createCard, createPackage, deleteThings, duplicatePlan, regroupPlans, updateCard as updateCardOp, type Regroup } from '../ops/cards'
import { createListRow, updateListRow } from '../ops/listRows'

// What a card is (its types, fields, the doc → card conversion) lives in src/model/cards.ts, without Firebase (S3).
export { ALL_TYPES, CARD_COLLECTION, CARD, TITLE_MAX, VALIDATIONS, isOnPlane } from '../model/cards'
export type { CardType, AnyType, Validation, CardFields, Card } from '../model/cards'
import { type AnyType, type Card, type CardFields, type CardType, type CardValue } from '../model/cards'
import { placeId } from '../model/placement'
import { boundsOf } from '../model/layout'
import { OWN_CARDS, type ListRow } from '../model/ownTypes'

// A card's doc: in `cards`, every type's (D-499's move; its x and y are top-level, so a drag writes them as ever).
const ref = (wid: string, _type: AnyType, id?: string) =>
  id ? doc(collection(db(), 'workspaces', wid, OWN_CARDS), id) : doc(collection(db(), 'workspaces', wid, OWN_CARDS))

// A card on a plane besides its home (D-281): fixed by the two, so a card is on a plane once.
const placeRef = (wid: string, plane: string, cardId: string) => doc(collection(db(), 'workspaces', wid, 'places'), placeId(plane, cardId))

// Where a card's spot on the plane it's shown on is stored: the card itself on its home, its place elsewhere.
export const spotRef = (wid: string, card: Card) => (card.on ? placeRef(wid, card.on, card.id) : ref(wid, card.type, card.id))
// For undo's labels: `an idea`, `a feature`.
const one = (type: AnyType) => a(typeWord(type).toLowerCase())

// Settled: a card's write the server refuses is said at the foot, never left to a `void` caller as an unhandled rejection.
const runUi: typeof runUiRaw = (...a) => settledWrite(runUiRaw(...a), undefined)

// Every write below is an op (S4, D-312: src/ops/cards.ts) applied as one undo step; the functions keep their old
// signatures, labels, undo keys and promises (resolved once the server has the write, or has refused it).

// A new card centred on `at` (plane px), on the grid, moved right past any card it would cover: one undo step.
// `type`: one of the six's or a workspace's own (`ct-…`, D-499 step 3.1).
export function addCard(wid: string, pieceId: string, type: string, at: [number, number], others: Card[]) {
  // No card made (no workspace shown, or refused): '' (callers select it, which selects nothing). Keyed as its title
  // is, so the title typed next (`fresh`) joins this step.
  return settledWrite(runUiWith(wid, `add ${one(type as AnyType)}`, (ctx) => {
    const plan = createCard(ctx, { type: type as CardType, plane: pieceId, where: { at, avoid: others } })
    return { plans: [plan], value: plan.ids.$new }
  }, '', (id) => ({ key: `card-title:${id}` })), '')
}

// The end of a drag: one undo step from where it started.
// `regroup`: what it went into or came out of on the way (D-531), in the same step.
export async function moveCard(wid: string, card: Card, to: [number, number], regroup: Regroup[] = []) {
  return runUi(wid, (ctx) => [updateCardOp(ctx, { card: card.id, plane: card.on, x: to[0], y: to[1] }), ...regroupPlans(ctx, regroup)], { label: `move ${one(card.type)}` })
}

// A holder's frame resized (D-531): its top-left on this plane and its size, one undo step.
export async function resizeHolder(wid: string, card: Card, box: { x: number; y: number; w: number; h: number }) {
  return runUi(wid, (ctx) => [updateCardOp(ctx, { card: card.id, plane: card.on, ...box })], { label: `resize ${typeWord(card.type).toLowerCase()}` })
}

// Several at once, one undo step: a folded feature carries its parts (D-164).
export async function moveCards(wid: string, moves: { card: Card; to: [number, number] }[], regroup: Regroup[] = []) {
  const label = `move ${moves.length > 1 ? `${moves.length} cards` : one(moves[0].card.type)}`
  return runUi(wid, (ctx) => [...moves.map((m) => updateCardOp(ctx, { card: m.card.id, plane: m.card.on, x: m.to[0], y: m.to[1] })), ...regroupPlans(ctx, regroup)], { label })
}

// Typing merges into one undo step.
// `fresh`: the first title of a card just made, one undo step with its making however long it took to type.
export function retitleCard(wid: string, card: Card, title: string, fresh = false) {
  return runUi(wid, (ctx) => [updateCardOp(ctx, { card: card.id, title })], { label: `rename ${one(card.type)}`, key: `card-title:${card.id}`, mergeAlways: fresh })
}

// A card just made, let go before it had a title: gone, with its step (D-250).
export const discardCard = (wid: string, card: Pick<Card, 'id' | 'type'>) => {
  // The UI's overlay may still replay its making.
  forgetRecent()
  return discardNew(ref(wid, card.type, card.id), `card-title:${card.id}`)
}

// Fields from its panel (D-219): `undefined` clears one. `notes` is stored as a competitor's `notes`, any other card's
// `body`. Typing in one field merges into one undo step.
export function updateCard(wid: string, card: Card, fields: Partial<CardFields>, what = 'edit') {
  const keys = Object.keys(fields).sort().join(',')
  const label = `${what} ${one(card.type)}`
  return runUi(wid, (ctx) => [updateCardOp(ctx, { card: card.id, fields })], { label, key: `card:${card.id}:${keys}` })
}

// A workspace's own type's fields (D-502), kept in the card's `values` by key: merged with the ones there, '' clears one.
export function updateCardValues(wid: string, card: Card, values: Record<string, CardValue>, what = 'edit') {
  const label = `${what} ${one(card.type)}`
  return runUi(wid, (ctx) => [updateCardOp(ctx, { card: card.id, values })], { label, key: `card:${card.id}:values:${Object.keys(values).sort().join(',')}` })
}

// A card that holds cards (D-239, D-531): a package or a type of the workspace with holds on, holding these cards on
// `plane`, its top-left at `at`; `size`, its frame as drawn (it may hold nothing then, and stays where drawn). Named
// `Package N`, `Release N`… One undo step; returns its id ('' when nothing was made).
export function addHolder(wid: string, plane: string, type: string, members: Card[], at: [number, number], size?: { w: number; h: number }) {
  const { value } = startUiWith(wid, `group as ${typeWord(type).toLowerCase()}`, (ctx) => {
    const plan = createPackage(ctx, { type, cards: members.map((m) => m.id), plane, x: at[0], y: at[1], ...size })
    return { plans: [plan], value: plan.ids.$new }
  }, '')
  return value
}

// A package folds its members in (`at`: where its card goes, where its band was) or lays them out again (`null`):
// one undo step (D-239). On the plane it's shown on only (D-281).
export function foldPackage(wid: string, card: Card, at: [number, number] | null) {
  return runUi(wid, (ctx) => [updateCardOp(ctx, { card: card.id, plane: card.on, folded: !!at, ...(at ? { x: at[0], y: at[1] } : {}) })], { label: at ? `fold ${one(card.type)}` : `unfold ${one(card.type)}` })
}

// A card's parts folded into it (D-225) or laid out again, on the plane it's shown on only (D-281): a fold changes its
// height, which on another plane could put it over its neighbours.
export function foldCard(wid: string, card: Card, folded: boolean) {
  return runUi(wid, (ctx) => [updateCardOp(ctx, { card: card.id, plane: card.on, folded })], { label: folded ? 'fold parts' : 'unfold parts' })
}

// Several cards and their links, and text with them, one undo step (D-227, D-229: a selection's Delete). Gone from every
// plane they're on, with what hangs off them (the op reads it from the workspace: `edges` and `places` are no longer
// needed and kept for the callers).
export function deleteCards(wid: string, list: Card[], _edges: Edge[] = [], labels: { id: string }[] = [], _places: { planeId: string; cardId: string }[] = []) {
  const n = list.length + labels.length
  const label = `delete ${n} ${labels.length ? 'things' : 'cards'}`
  // What a collaborator deleted a moment ago is left out; the rest goes.
  return runUi(wid, (ctx) => [{ ...deleteThings(ctx, { ids: present(ctx, [...list.map((c) => c.id), ...labels.map((l) => l.id)]), everywhere: true }), label }], { label })
}

// The same fields on several cards, one undo step (a selection's tag); `values` a made type's, null clearing one.
export function updateCards(wid: string, list: { card: Card; fields?: Partial<CardFields>; values?: Record<string, unknown> }[], what: string) {
  return runUi(wid, (ctx) => list.map((x) => updateCardOp(ctx, { card: x.card.id, fields: x.fields, values: x.values })), { label: what })
}

// Copies of cards (and text, D-229) on a plane, moved by `by`, with the links between them (D-227: paste, duplicate):
// one undo step. Returns the new ids, cards then text. `rows`: their lists' rows as they were copied, else as they are.
export function copyCards(wid: string, pieceId: string, list: Card[], edges: Edge[], by: [number, number], labels: ({ id: string; x: number; y: number } & Record<string, unknown>)[] = [], rows?: ListRow[]) {
  return copyCardsOp(wid, pieceId, list, edges, by, labels, rows).ids
}

// As copyCards, with the write to wait for (R4): `applied` resolves once it's recorded and issued locally.
function copyCardsOp(wid: string, pieceId: string, list: Card[], edges: Edge[], by: [number, number], labels: ({ id: string; x: number; y: number } & Record<string, unknown>)[] = [], rows?: ListRow[]) {
  const { value: ids, applied } = startUiWith(wid, 'duplicate these', (ctx) => {
    const { plan, ids } = duplicatePlan(ctx, { to: pieceId, by, source: { cards: list, edges, labels, rows } })
    return { plans: [plan], value: ids }
  }, [] as string[])
  return { ids, applied }
}

// With its links (D-207), its places on other planes (D-281) and what hangs off it (evidence, a competitor's features,
// matches): one undo step brings them all back. Read from the workspace; `edges` and `places` are kept for the callers.
export function deleteCard(wid: string, card: Card, _edges: Edge[] = [], _places: { planeId: string; cardId: string }[] = []) {
  return runUi(wid, (ctx) => [deleteThings(ctx, { ids: present(ctx, [card.id]), everywhere: true })], { label: `delete ${one(card.type)}` })
}

export const cardRef = ref

// The box round a plane's cards, in its px; null when it has none.
export function cardBounds(cards: Card[]) {
  if (!cards.length) return null
  return boundsOf(cards.map((c) => (cardBoxOf(c))))
}

// A row of a list inside a card of a workspace's own type (D-499 phase 4.2): added with its name, changed field by field,
// taken away; each one undo step through the ops (ops/listRows.ts), as the agent writes them.
export function addListRow(wid: string, card: Card, name: string, values: Record<string, string | number> = {}) {
  return runUi(wid, (ctx) => [createListRow(ctx, { card: card.id, name, values })], { label: 'add a row' })
}
export function updateListRowValues(wid: string, row: string, change: { name?: string; values?: Record<string, string | number> }) {
  return runUi(wid, (ctx) => [updateListRow(ctx, { row, ...change })], { label: 'edit a row', key: `row:${row}:${Object.keys(change.values ?? {}).sort().join(',')}${change.name !== undefined ? ':name' : ''}` })
}
// Which card a row is matched to (D-538), when its list is compared with a type; null none. One undo step.
export function matchListRow(wid: string, row: string, ours: string | null) {
  return runUi(wid, (ctx) => [updateListRow(ctx, { row, ours })], { label: 'match a row' })
}
export function removeListRow(wid: string, row: string) {
  return runUi(wid, (ctx) => [deleteThings(ctx, { ids: [row] })], { label: 'remove a row' })
}
