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
// One of its rows of a kind its type no longer offers: drawn under its own word.
export const withDeadKind = (ws: Ws): Ws => ({ ...withSupplier(ws), listRows: SUPPLIER_ROWS.map((r) => (r.id === 'row-gouda' ? { ...r, values: { ...r.values, kind: 'dairy' } } : r)) })
export const withHolder = (ws: Ws): Ws => {
  showOwnTypes([ownTypeDef(RELEASE)])
  return { ...ws, cardTypes: [RELEASE], cards: [...ws.cards, HOLDER] }
}
