// Panels in the gallery (D-324, G3): Pazar's made-up threads (demo/fixtures/threads.ts, the lessons' too) shown with
// their messages, and small changes to Pazar a panel needs to show more.
import type { Card } from '../data/cards'
import { THREADS, setMessages, setSeen, threadMessages } from '../demo/fixtures/threads'
import { P, PAZAR } from './canvas'
import { showOwnTypes } from '../model/cardTypes'
import { ownTypeDef, type CardTypeDoc, type ListRow } from '../model/ownTypes'

type Ws = typeof PAZAR

// The threads on Pazar, their messages readable in Firebase in memory (D-494), nothing read yet (new ones are new to
// you, the made-up person signed in: demo/inMemory.ts).
export { THREADS, setMessages, setSeen, threadMessages }
export const withThreads = (ws: Ws): Ws => ({ ...ws, threads: THREADS })

// A package round three of 02 Product's features (D-239).
export const PACKAGE: Card = { id: 'pk-launch', type: 'package', pieceId: P.product, title: 'Launch at Factory', x: 0, y: 0, memberIds: ['f-pickup', 'f-qr', 'f-counter'] }
export const withPackage = (ws: Ws): Ws => ({ ...ws, cards: [...ws.cards, PACKAGE] })

// A competitor's feature matched to ours (D-133's `≈ our`), so a feature's panel has a `matched by` row.
export const withMatch = (ws: Ws): Ws => ({ ...ws, comparisons: [{ id: 'cmp-1', featureId: 'f-pickup', competitorId: 'k-shef', competitorFeatureId: 's-1' }] })

// Two parts under the pre-order feature (D-225).
export const withParts = (ws: Ws): Ws => ({
  ...ws,
  cards: [
    ...ws.cards,
    { ...ws.cards.find((c) => c.id === 'f-pickup')!, id: 'f-cutoff', title: 'Order cut-off at 9 pm', status: 'shipped', priority: undefined, criteria: undefined, x: 0, y: 450 },
    { ...ws.cards.find((c) => c.id === 'f-pickup')!, id: 'f-slot', title: 'Pickup slot at checkout', status: 'building', priority: undefined, criteria: undefined, x: 225, y: 450 },
  ],
  edges: [
    ...ws.edges,
    { id: 'po-cutoff', fromId: 'f-cutoff', fromType: 'feature', toId: 'f-pickup', toType: 'feature', kind: 'part-of' },
    { id: 'po-slot', fromId: 'f-slot', fromType: 'feature', toId: 'f-pickup', toType: 'feature', kind: 'part-of' },
  ],
})

// A workspace's own card type (D-502) and a card of it on 01 Lunch, its fields kept in `values`.
export const REVENUE: CardTypeDoc = { id: 'ct-revenue', name: 'Revenue', tone: 'slate', meaning: 'Where money comes from, as the source states it.', fields: [{ key: 'amount', label: 'Amount', kind: 'text' }, { key: 'kind', label: 'Kind', kind: 'choice', options: ['sales', 'subscription', 'ads'] }] }
export const OWN_CARD: Card = { id: 'o-ads', type: 'ct-revenue' as Card['type'], pieceId: P.lunch, title: 'Advertising', x: 1250, y: 25, notes: '60 % of revenue. [Annual report](https://example.com/report)', values: { amount: '€1.2bn (2025)', kind: 'ads' } }
// The type made known to the app's registry, as a workspace's listener does.
export const knowOwnType = () => showOwnTypes([ownTypeDef(REVENUE)])
export const withOwnType = (ws: Ws): Ws => {
  knowOwnType()
  return { ...ws, cardTypes: [REVENUE], cards: [...ws.cards, OWN_CARD] }
}

// A workspace's own type that holds cards (D-499 phase 4.1), as a package does, and a card of it holding three features
// on 03 Product, folded into it.
export const RELEASE: CardTypeDoc = { id: 'ct-release', name: 'Release', tone: 'lime', icon: 'flag', meaning: 'What ships together, and when.', holds: true, fields: [{ key: 'when', label: 'When', kind: 'text', show: 'face' }] }
export const HOLDER: Card = { id: 'o-pilot', type: 'ct-release' as Card['type'], pieceId: P.product, title: 'Pilot at Factory', x: 0, y: 0, memberIds: ['f-pickup', 'f-qr', 'f-counter'], values: { when: 'March' } }
// A type with a list inside (phase 4.2): a supplier's products, grouped by what they are.
export const SUPPLIER: CardTypeDoc = {
  id: 'ct-supplier',
  name: 'Supplier',
  tone: 'sand',
  icon: 'box',
  meaning: 'Who we buy from, and what.',
  fields: [{ key: 'city', label: 'City', kind: 'text', show: 'face' }],
  list: { one: 'product', fields: [{ key: 'price', label: 'Price', kind: 'number' }, { key: 'kind', label: 'Kind', kind: 'choice', options: ['bread', 'cheese', 'drinks'] }], groupBy: 'kind' },
}
export const SUPPLIER_CARD: Card = { id: 'o-lenz', type: 'ct-supplier' as Card['type'], pieceId: P.lunch, title: 'Bakery Lenz', x: 1250, y: 175, values: { city: 'Köln' } }
export const SUPPLIER_ROWS: ListRow[] = [
  { id: 'row-croissant', cardId: 'o-lenz', list: 'rows', values: { name: 'Croissant', price: 2.5, kind: 'bread' }, createdAt: 1 },
  { id: 'row-rye', cardId: 'o-lenz', list: 'rows', values: { name: 'Rye loaf', price: 4.2, kind: 'bread' }, createdAt: 2 },
  { id: 'row-gouda', cardId: 'o-lenz', list: 'rows', values: { name: 'Gouda', kind: 'cheese' }, createdAt: 3 },
  { id: 'row-new', cardId: 'o-lenz', list: 'rows', values: { name: 'Seasonal tart' }, createdAt: 4 },
]
export const withSupplier = (ws: Ws): Ws => {
  showOwnTypes([ownTypeDef(SUPPLIER)])
  return { ...ws, cardTypes: [SUPPLIER], cards: [...ws.cards, SUPPLIER_CARD], listRows: SUPPLIER_ROWS }
}
// A workspace's own type read by the lenses (D-499 phase 8): its cards with a number, two choices and a list inside,
// beside Pazar's, on 01 Lunch.
const DEAL: CardTypeDoc = {
  id: 'ct-deal',
  name: 'Deal',
  tone: 'gold',
  icon: 'coin',
  meaning: 'A company we are selling to, and where it stands.',
  createdAt: 1,
  fields: [
    { key: 'price', label: 'Price a month', kind: 'number' },
    { key: 'stage', label: 'Stage', kind: 'choice', options: ['first call', 'trial', 'signed', 'lost'] },
    { key: 'size', label: 'Size', kind: 'choice', options: ['small', 'medium', 'large'] },
  ],
  list: { one: 'need', fields: [] },
}
const deal = (n: number, title: string, values: Record<string, string | number>): Card => ({ id: `o-deal-${n}`, type: 'ct-deal' as Card['type'], pieceId: P.lunch, title, x: 1250, y: 25 + n * 125, values })
const DEALS: Card[] = [
  deal(0, 'Factory canteen', { price: 1200, stage: 'trial', size: 'large' }),
  deal(1, 'Studio Nord', { price: 90, stage: 'signed', size: 'small' }),
  deal(2, 'City library', { price: 340, stage: 'first call', size: 'medium' }),
  deal(3, 'Harbour offices', { stage: 'first call', size: 'large' }),
  deal(4, 'Print shop Weber', {}),
]
const DEAL_ROWS: ListRow[] = [
  { id: 'need-invoice', cardId: 'o-deal-0', list: 'rows', values: { name: 'One invoice a month' }, createdAt: 1 },
  { id: 'need-allergens', cardId: 'o-deal-0', list: 'rows', values: { name: 'Allergens on every dish' }, createdAt: 2 },
  { id: 'need-card', cardId: 'o-deal-1', list: 'rows', values: { name: 'Pay by card' }, createdAt: 3 },
]
export const withDeals = (ws: Ws): Ws => {
  showOwnTypes([ownTypeDef(DEAL)])
  return { ...ws, cardTypes: [DEAL], cards: [...ws.cards, ...DEALS], listRows: DEAL_ROWS }
}
// Pazar's piece `id` given another setup, over the deals.
export const dealsIn = (id: string, setup: Partial<Ws['pieces'][number]>) => (ws: Ws): Ws => {
  const w = withDeals(ws)
  return { ...w, pieces: w.pieces.map((p) => (p.id === id ? { ...p, ...setup } : p)) }
}
export const DEALS_TABLE = dealsIn(P.table, {
  name: 'Deals by price',
  table: {
    rows: { rules: [{ field: 'type', values: ['ct-deal'] }], items: [] },
    cols: [
      { id: 'd-type', field: 'type' },
      { id: 'd-price', field: 'ct-deal:price' },
      { id: 'd-stage', field: 'ct-deal:stage' },
      { id: 'd-gone', field: 'ct-deal:gone' },
    ],
    sort: { col: 'd-price', desc: true },
  },
})

// A type with a plan and one others are for (D-523), on 02 Product: two projects rated beside Pazar's features, one for a
// segment, and the same on Pazar's deck as priorities.
export const PROJECT: CardTypeDoc = { id: 'ct-project', name: 'Project', tone: 'lime', icon: 'target', meaning: 'Work we plan beside the product.', plan: true, createdAt: 1, fields: [{ key: 'owner', label: 'Owner', kind: 'text', show: 'face' }] }
export const SEGMENT: CardTypeDoc = { id: 'ct-segment', name: 'Segment', tone: 'fuchsia', icon: 'people', meaning: 'A group of people we plan for.', role: 'who', createdAt: 2 }
// Types like two of the six (D-525): a headache, like a problem, tested; a substitute, like a competitor, its features
// listed beside a list of its own. On 02 Product, where ours are to match them to.
export const HEADACHE: CardTypeDoc = { id: 'ct-headache', name: 'Headache', tone: 'slate', icon: 'flag', meaning: 'A problem our own staff have.', role: 'pain', tested: true, createdAt: 3 }
export const SUBSTITUTE: CardTypeDoc = { id: 'ct-substitute', name: 'Substitute', tone: 'sand', icon: 'box', meaning: 'What people use instead of any app.', role: 'rival', createdAt: 4, list: { one: 'Cost' } }
export const HEADACHE_CARD: Card = { id: 'o-ache', type: 'ct-headache' as Card['type'], pieceId: P.product, title: 'Paper orders get lost at noon', x: 0, y: 625, validation: 'testing', values: { validation: 'testing' } }
export const SUBSTITUTE_CARD: Card = { id: 'o-phone', type: 'ct-substitute' as Card['type'], pieceId: P.product, title: 'Calling the restaurant', x: 225, y: 625 }
export const withAlike = (ws: Ws): Ws => {
  showOwnTypes([ownTypeDef(HEADACHE), ownTypeDef(SUBSTITUTE)])
  const ours = ws.cards.find((c) => c.type === 'feature')!
  return {
    ...ws,
    cardTypes: [HEADACHE, SUBSTITUTE],
    cards: [...ws.cards, HEADACHE_CARD, SUBSTITUTE_CARD],
    evidence: [...ws.evidence, { id: 'ev-ache', nodeId: HEADACHE_CARD.id, nodeType: HEADACHE_CARD.type, kind: 'observation', text: 'Two of nine orders gone on Tuesday', stance: 'supports', createdAt: 1 }],
    competitorFeatures: [
      ...ws.competitorFeatures,
      { id: 'cf-talk', competitorId: SUBSTITUTE_CARD.id, name: 'Ask for anything', category: 'Ordering', createdAt: 1 },
      { id: 'cf-later', competitorId: SUBSTITUTE_CARD.id, name: 'Pay when it comes', category: 'Paying', createdAt: 2 },
    ],
    comparisons: [...ws.comparisons, { id: `${ours.id}_${SUBSTITUTE_CARD.id}`, featureId: ours.id, competitorId: SUBSTITUTE_CARD.id, competitorFeatureId: 'cf-talk' }],
    listRows: [...(ws.listRows ?? []), { id: 'row-call', cardId: SUBSTITUTE_CARD.id, list: 'rows', values: { name: 'Ten minutes on hold' }, createdAt: 1 }],
  }
}
export const PROJECT_CARD: Card = { id: 'o-oven', type: 'ct-project' as Card['type'], pieceId: P.product, title: 'A second oven', x: 0, y: 450, priority: 'P1', impact: 'high', effort: 'S', values: { owner: 'Ana', priority: 'P1', impact: 'high', effort: 'S' } }
export const SEGMENT_CARD: Card = { id: 'o-night', type: 'ct-segment' as Card['type'], pieceId: P.product, title: 'Night shift', x: 225, y: 450 }
export const withPlanned = (ws: Ws): Ws => {
  showOwnTypes([ownTypeDef(PROJECT), ownTypeDef(SEGMENT)])
  return {
    ...ws,
    cardTypes: [PROJECT, SEGMENT],
    cards: [...ws.cards, PROJECT_CARD, SEGMENT_CARD, { ...PROJECT_CARD, id: 'o-van', title: 'A van of our own', x: 0, y: 575, priority: undefined, impact: 'high', effort: 'L', values: { impact: 'high', effort: 'L' } }],
    edges: [...ws.edges, { id: 'for-oven', fromId: PROJECT_CARD.id, fromType: PROJECT.id, toId: SEGMENT_CARD.id, toType: SEGMENT.id, kind: 'for' }],
  }
}

// One of its rows of a kind its type no longer offers: drawn under its own word.
export const withDeadKind = (ws: Ws): Ws => ({ ...withSupplier(ws), listRows: SUPPLIER_ROWS.map((r) => (r.id === 'row-gouda' ? { ...r, values: { ...r.values, kind: 'dairy' } } : r)) })
export const withHolder = (ws: Ws): Ws => {
  showOwnTypes([ownTypeDef(RELEASE)])
  return { ...ws, cardTypes: [RELEASE], cards: [...ws.cards, HOLDER] }
}
// The deals down a matrix's side, one open on what it needs (D-499 phase 8), its cell read from them.
export const DEALS_MATRIX = (ws: Ws): Ws => {
  const was = ws.pieces.find((p) => p.id === P.matrix)!.matrix!
  const cell = (row: string, col: string, step: number) => ({ id: `${P.matrix}_${row}_${col}`, matrixId: P.matrix, row, col, value: was.steps[step].id, updatedAt: 1 })
  return {
    ...dealsIn(P.matrix, { name: 'Deals on what we have', matrix: { ...was, rows: { type: 'ct-deal' as Card['type'], items: [], unfold: 'list', open: ['o-deal-0'] }, cols: { items: [{ id: 'd-now', name: 'today' }, { id: 'd-next', name: 'next release' }], noun: 'when' } } })(ws),
    cells: [cell('o-deal-0~need-invoice', 'd-now', 3), cell('o-deal-0~need-allergens', 'd-now', 0), cell('o-deal-0~need-allergens', 'd-next', 2), cell('o-deal-1~need-card', 'd-now', 2), cell('o-deal-2', 'd-now', 1)],
  }
}
