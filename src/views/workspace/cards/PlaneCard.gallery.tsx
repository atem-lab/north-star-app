import type { ReactNode } from 'react'
import { example } from '../../../gallery/example'
import { CARD, type Card } from '../../../data/cards'
import type { CompetitorFeature } from '../../../data/competitorFeatures'
import { ALL_TYPES } from '../../../model/cards'
import { byCategory, foldedHeight, openHeight } from '../../../model/cardInside'
import type { Facts } from '../plane/cardFacts'
import { GRID } from '../../../data/grid'
import { PackageBand, PlaneCard, type Detail } from './PlaneCard'
import { TITLE } from '../../../gallery/samples'
import { OWN_CARD, SUPPLIER, SUPPLIER_CARD, knowOwnType } from '../../../gallery/panels'
import { showOwnTypes } from '../../../model/cardTypes'
import { ownTypeDef } from '../../../model/ownTypes'
import type { FaceRow } from '../../../model/cardInside'
import type { CardTypeDoc } from '../../../model/ownTypes'
import { CARD_WIDE_W } from '../../../model/cards'
import { factsOf } from '../../../model/cardFacts'

// Cards at their plane size (200 × 100, taller when they hold something), as in a focused plane at 100 %.
// A status for the three that have one, so each lamp shows (D-409).
const SURE: Partial<Record<Card['type'], Card['validation']>> = { customer: 'testing', problem: 'validated', idea: 'hypothesis' }
const of = (type: Card['type'], more: Partial<Card> = {}): Card => ({ id: `c-${type}`, type, pieceId: 'p', title: TITLE[type], x: 0, y: 0, validation: SURE[type], ...more })
const FACTS: Record<string, Facts> = {
  customer: { head: 'testing', proof: { supports: 2, contradicts: 1, clash: false }, meta: 'for 3 problems' },
  problem: { head: 'validated', proof: { supports: 0, contradicts: 2, clash: true }, clash: true, meta: '[Office workers]' },
  competitor: { head: 'Germany · Europe', meta: '4 features' },
  idea: { head: 'hypothesis', meta: 'solves 1 problem', tasks: { done: 1, all: 3 } },
  feature: { head: 'P1', meta: 'impact high · effort low', tasks: { done: 2, all: 2 }, planes: 2 },
  package: { head: '★ 4/5', meta: '3 inside' },
}
const NONE = new Set<string>()
const at = (h = CARD.h) => ({ position: 'relative' as const, width: CARD.w, height: h })
const grid = (n: ReactNode) => <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)', maxWidth: 3 * CARD.w + 80, alignItems: 'flex-start' }}>{n}</div>
const card = (c: Card, more: Partial<Parameters<typeof PlaneCard>[0]> = {}, h = CARD.h) => (
  <div key={c.id} style={at(h)}>
    <PlaneCard card={c} facts={FACTS[c.type]} detail="full" editor parts={0} matched={NONE} open={false} style={{ position: 'absolute', inset: 0 }} {...more} />
  </div>
)
const every = (detail: Detail) => grid(ALL_TYPES.map((t) => card(of(t), { detail })))

const features: CompetitorFeature[] = [
  { id: 'f1', competitorId: 'c-competitor', name: 'Order ahead', category: 'ordering', availability: 'free', createdAt: 0 },
  { id: 'f2', competitorId: 'c-competitor', name: 'Group order', category: 'ordering', availability: 'paid', createdAt: 0 },
  { id: 'f3', competitorId: 'c-competitor', name: 'Live tracking', category: 'delivery', availability: 'free', createdAt: 0 },
  { id: 'f4', competitorId: 'c-competitor', name: 'Office drop-off', category: 'delivery', availability: 'enterprise', createdAt: 0 },
]
const matched = new Set(['f1', 'f3'])
// A supplier's products (phase 4.2): grouped under their kind in its order, the rest of their values after the name.
const products: FaceRow[] = [
  { id: 'r1', name: 'Croissant', category: 'bread', availability: '2.5', createdAt: 1 },
  { id: 'r2', name: 'Rye loaf', category: 'bread', availability: '4.2', createdAt: 2 },
  { id: 'r3', name: 'Gouda', category: 'cheese', createdAt: 3 },
  { id: 'r4', name: 'Seasonal tart', createdAt: 4 },
]
const parts = [
  { card: of('feature', { id: 'p1', title: 'Scan the QR', status: 'planned' }), depth: 0 },
  { card: of('feature', { id: 'p2', title: 'Pay in the browser', status: 'building' }), depth: 1 },
  { card: of('feature', { id: 'p3', title: 'Pickup number', status: 'idea' }), depth: 0 },
]
const members = [of('customer'), of('problem'), of('feature')]

// A deal whose face is its own (D-538 step 1.5): its health a lamp by the badge, its size a bar and its notes two lines
// as rows, its value and owner at the foot; wide, and the same type at a card's width with its looks the plainest.
const FACED: CardTypeDoc = {
  id: 'ct-faced', name: 'Deal', tone: 'gold', createdAt: 1,
  fields: [
    { key: 'health', label: 'Health', kind: 'choice', options: ['on track', 'at risk', 'lost'], show: 'head' },
    { key: 'size', label: 'Size', kind: 'choice', options: ['S', 'M', 'L', 'XL'], show: 'face' },
    { key: 'notes', label: 'Notes', kind: 'long', show: 'face' },
    { key: 'value', label: 'Value', kind: 'money', show: 'foot' },
    { key: 'owner', label: 'Owner', kind: 'text', show: 'foot' },
  ],
  stage: { key: 'health', means: { 'on track': 'going', lost: 'stopped' } },
  face: { looks: { health: 'lamp', size: 'bar', notes: 'text', value: 'word' }, wide: true },
}
const TAGGED: CardTypeDoc = {
  id: 'ct-tagged', name: 'Lead', tone: 'fuchsia', createdAt: 2,
  fields: [
    { key: 'tier', label: 'Tier', kind: 'choice', options: ['gold', 'silver'], show: 'head' },
    { key: 'channels', label: 'Channels', kind: 'choices', options: ['email', 'phone', 'events', 'ads'], show: 'face' },
    { key: 'city', label: 'City', kind: 'text', show: 'face' },
  ],
  face: { looks: { tier: 'chip', channels: 'chip', city: 'word' } },
}
const FACED_CARDS = [
  { id: 'fd-1', type: 'ct-faced', title: 'Acme lunch for 40', pieceId: 'p', x: 0, y: 0, values: { health: 'on track', size: 'L', notes: 'Wants a trial week first, then a monthly order for the whole floor.', value: 18000, owner: 'Ada' } },
  { id: 'fd-2', type: 'ct-tagged', title: 'Bakery Lenz', pieceId: 'p', x: 0, y: 0, values: { tier: 'gold', channels: ['email', 'events', 'ads', 'phone'], city: 'Köln' } },
] as unknown as Card[]

export default example({
  name: 'PlaneCard',
  place: 'canvas/cards',
  also: ['canvas/pieces'],
  file: 'src/views/workspace/cards/PlaneCard.tsx',
  note: 'a card on a plane (D-187, D-358, D-409): a bare face lightly tinted in its type, the type a badge, a status a lamp; full, compact (the title under a pill of its colour) or far (bars) by its size on screen',
  states: {
    'every type, full': () => every('full'),
    'compact (zoomed out)': () => every('compact'),
    'far (bars)': () => every('far'),
    'a workspace’s own type, its fields on the face (D-502)': () => {
      knowOwnType()
      return grid([
        card({ ...OWN_CARD, x: 0, y: 0 }, { facts: undefined }),
        card({ ...OWN_CARD, id: 'o-long', title: 'Classifieds marketplaces in Europe and North America', values: { amount: '€2.4bn (2025)' } }, { facts: undefined }),
        card({ ...OWN_CARD, id: 'o-none', title: 'Licensing', values: undefined }, { facts: undefined }),
      ])
    },
    'the workspace’s fill still coming': () => grid(ALL_TYPES.map((t) => card(of(t), { filling: true, facts: t === 'competitor' ? { ...FACTS.competitor, meta: 'vs 2' } : FACTS[t] }))),
    'every status (its lamp)': () =>
      grid(
        (['hypothesis', 'testing', 'validated', 'invalidated'] as const).map((v) =>
          card(of('problem', { id: `c-${v}`, validation: v }), { facts: { head: v, meta: '[Office workers]' } }),
        ),
      ),
    'empty (its question)': () => grid(ALL_TYPES.map((t) => card(of(t, { title: '' }), { facts: undefined }))),
    'long title, tags': () =>
      grid(
        <>
          {card(of('idea', { title: 'Let stall owners take pre-orders from the office towers around the market before the lunch rush starts every day of the week' }))}
          {card(of('customer', { tags: ['b2c', 'berlin', 'pilot', 'lunch', 'office'] }))}
          {card(of('problem', { tags: ['time'] }))}
        </>,
      ),
    'a competitor, closed': () => grid(card(of('competitor'), { features, matched })),
    'a competitor, open': () => grid(card(of('competitor'), { features, matched, open: true }, openHeight(byCategory(features)))),
    'an own type’s list, closed and open (phase 4.2)': () => {
      showOwnTypes([ownTypeDef(SUPPLIER)])
      const order = ['bread', 'cheese', 'drinks']
      return grid([
        card({ ...SUPPLIER_CARD, x: 0, y: 0 }, { facts: undefined, features: products }),
        card({ ...SUPPLIER_CARD, id: 'o-lenz-open', x: 0, y: 0 }, { facts: undefined, features: products, open: true }, openHeight(byCategory(products, order))),
      ])
    },
    'an own type’s face: by the badge, rows and foot in their looks, wide (D-538)': () => {
      showOwnTypes([ownTypeDef(FACED), ownTypeDef(TAGGED)])
      const facts = factsOf(FACED_CARDS, { evidence: [], competitorFeatures: [], edges: [] })
      return grid(
        FACED_CARDS.map((c) => (
          <div key={c.id} style={{ ...at(), width: c.id === 'fd-1' ? CARD_WIDE_W : CARD.w }}>
            <PlaneCard card={c} facts={facts.get(c.id)} detail="full" editor parts={0} matched={NONE} open={false} style={{ position: 'absolute', inset: 0 }} />
          </div>
        )),
      )
    },
    'a feature, folded': () => grid(card(of('feature', { folded: true }), { parts: 3, rows: parts }, foldedHeight(parts.length))),
    'a feature with parts, out': () => grid(card(of('feature'), { parts: 3 })),
    'a package, folded': () => grid(card(of('package', { folded: true }), { parts: 3, rows: members.map((m) => ({ card: m, depth: 0 })), inPkg: new Map() }, foldedHeight(members.length))),
    'a package, unfolded (its band)': () => (
      <div style={{ position: 'relative', width: 3 * CARD.w, height: GRID }}>
        <PackageBand card={of('package')} facts={FACTS.package} members={members} editor onFold={() => {}} />
      </div>
    ),
    // D-531: empty, nothing to fold, it says so.
    'a package, empty (its band)': () => (
      <div style={{ position: 'relative', width: 3 * CARD.w, height: GRID }}>
        <PackageBand card={of('package')} facts={FACTS.package} members={[]} editor onFold={() => {}} />
      </div>
    ),
    'viewer (no fold button press)': () => grid(card(of('feature'), { parts: 3, editor: false })),
  },
})
