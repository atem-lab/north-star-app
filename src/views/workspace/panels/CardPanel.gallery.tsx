import { example } from '../../../gallery/example'
import { PAZAR, onCanvas, P } from '../../../gallery/canvas'
import { HEADACHE_CARD, HOLDER, OWN_CARD, PACKAGE, PROJECT_CARD, REVENUE, SEGMENT_CARD, SUBSTITUTE_CARD, SUPPLIER, SUPPLIER_CARD, withAlike, withDeadKind, withHolder, withOwnType, withPackage, withPlanned, withSupplier } from '../../../gallery/panels'
import { showOwnTypes } from '../../../model/cardTypes'
import { ownTypeDef, type CardTypeDoc } from '../../../model/ownTypes'

// The same type with a choice whose values aren't given yet: the panel says so, nothing to pick.
const UNSET: CardTypeDoc = { ...REVENUE, fields: [...(REVENUE.fields ?? []), { key: 'channel', label: 'Channel', kind: 'choice' }] }
const withUnsetChoice: typeof withOwnType = (ws) => {
  const out = withOwnType(ws)
  showOwnTypes([ownTypeDef(UNSET)])
  return { ...out, cardTypes: [UNSET] }
}

// The same type with several values given to tick, several typed freely, and a site (D-538, founder-bundle.md §8 1.1).
const SEVERAL: CardTypeDoc = { ...REVENUE, fields: [...(REVENUE.fields ?? []), { key: 'channels', label: 'Channels', kind: 'choices', options: ['email', 'phone', 'events'] }, { key: 'markets', label: 'Markets', kind: 'choices' }, { key: 'site', label: 'Site', kind: 'link' }] }
const withSeveral: typeof withOwnType = (ws) => {
  const out = withOwnType(ws)
  showOwnTypes([ownTypeDef(SEVERAL)])
  return { ...out, cardTypes: [SEVERAL], cards: out.cards.map((c) => (c.id === OWN_CARD.id ? { ...c, values: { ...c.values, channels: ['email', 'events'], markets: ['Germany', 'US'], site: 'https://www.example.com/ads' } } : c)) }
}

// The same type with its fields under groups (D-538, founder-bundle.md §8 1.2): the panel a section for each.
const GROUPED: CardTypeDoc = { ...REVENUE, fields: [{ key: 'amount', label: 'Amount', kind: 'text' }, { key: 'kind', label: 'Kind', kind: 'choice', options: ['sales', 'subscription', 'ads'] }, { key: 'site', label: 'Site', kind: 'link' }, { key: 'year', label: 'Year', kind: 'number' }], groups: { amount: 'Money', kind: 'Money', site: 'Where it is said' } }
const withGroups: typeof withOwnType = (ws) => {
  const out = withOwnType(ws)
  showOwnTypes([ownTypeDef(GROUPED)])
  return { ...out, cardTypes: [GROUPED], cards: out.cards.map((c) => (c.id === OWN_CARD.id ? { ...c, values: { ...c.values, site: 'https://example.com/report', year: 2025 } } : c)) }
}

// D-538 step 1.3: the same type judged on must-haves, its card listing two.
const withJudged: typeof withOwnType = (ws) => {
  const out = withGroups(ws)
  const judged = { ...GROUPED, judged: true }
  showOwnTypes([ownTypeDef(judged)])
  return { ...out, cardTypes: [judged], cards: out.cards.map((c) => (c.id === OWN_CARD.id ? { ...c, criteria: [{ id: 'noon', text: 'Ready by noon' }, { id: 'cheap', text: 'Under €10' }] } : c)) }
}

// D-538 step 1.4: the supplier's products compared with ideas, the croissant matched to the first idea on 01 Lunch.
const comparedIdea = (ws: Parameters<typeof withSupplier>[0]) => ws.cards.find((c) => c.type === 'idea' && c.pieceId === P.lunch)!
const withCompared: typeof withSupplier = (ws) => {
  const out = withSupplier(ws)
  const compared = { ...SUPPLIER, list: { ...SUPPLIER.list!, compares: 'idea' } }
  showOwnTypes([ownTypeDef(compared)])
  return { ...out, cardTypes: [compared], listRows: (out.listRows ?? []).map((r) => (r.id === 'row-croissant' ? { ...r, ours: comparedIdea(out).id } : r)) }
}

// D-538 step 1.6: the planned type rests on an idea (and the problem it solves) as a feature does, both on its plane.
const withBacked: typeof withPlanned = (ws) => {
  const out = withPlanned(ws)
  const idea = { ...PROJECT_CARD, id: 'i-night', type: 'idea' as const, title: 'Bake at night, sell at dawn', x: 1500, y: 0, validation: 'testing' as const, values: undefined, priority: undefined, impact: undefined, effort: undefined }
  const problem = { ...idea, id: 'r-queue', type: 'problem' as const, title: 'The morning queue is too long', x: 1500, y: 300, validation: 'validated' as const }
  const link = (id: string, from: { id: string; type: string }, kind: string, to: { id: string; type: string }) => ({ id, fromId: from.id, fromType: from.type, toId: to.id, toType: to.type, kind })
  return { ...out, cards: [...out.cards, idea, problem], edges: [...out.edges, link('oven-rests', PROJECT_CARD, 'relates', idea), link('night-solves', idea, 'solves', problem)] }
}

const lunch = (card: string, note?: string) => onCanvas({ only: [P.lunch], focus: P.lunch, card, note })
const product = (card: string, note?: string) => onCanvas({ only: [P.product], focus: P.product, card, note })

export default example({
  name: 'Card panel',
  place: 'panels/cards',
  file: 'src/views/workspace/panels/CardPanel.tsx',
  note: 'a card’s right panel (D-221, D-516): only the sections that hold something, in plain words; the rest in one Add row',
  states: {
    customer: lunch('c-office'),
    problem: lunch('r-greasy', 'validated, with evidence for it'),
    idea: lunch('i-preorder', 'testing: one for, one against'),
    'invalidated customer': lunch('c-gyms'),
    feature: product('f-pickup', 'plan, criteria, rests on, tasks'),
    competitor: product('k-wolt', 'profile, regions, its features'),
    package: onCanvas({ only: [P.product], focus: P.product, change: withPackage, card: PACKAGE.id, note: 'rating, what it holds, confidence from it' }),
    'a workspace’s own type (D-502)': onCanvas({ only: [P.lunch], focus: P.lunch, change: withOwnType, card: OWN_CARD.id, note: 'its fields from `values`: a choice picked, text typed in place' }),
    'an own type’s several values and a site (D-538)': onCanvas({ only: [P.lunch], focus: P.lunch, change: withSeveral, card: OWN_CARD.id, note: 'channels ticked among its values, markets typed freely as tags, the site typed with `open` beside it' }),
    'an own type’s fields under groups (D-538)': onCanvas({ only: [P.lunch], focus: P.lunch, change: withGroups, card: OWN_CARD.id, note: 'a section for each group, in the order each first comes; a field in none under details' }),
    'an own type judged on must-haves (D-538)': onCanvas({ only: [P.lunch], focus: P.lunch, change: withJudged, card: OWN_CARD.id, note: '`judged on`, its two must-haves as a feature’s, each to be scored where a matrix unfolds it' }),
    'an own type’s choice with no values yet': onCanvas({ only: [P.lunch], focus: P.lunch, change: withUnsetChoice, card: OWN_CARD.id, note: '`no values yet`, nothing to pick until its type gives some' }),
    'an own type that holds cards (phase 4)': onCanvas({ only: [P.product], focus: P.product, change: withHolder, card: HOLDER.id, note: 'its field, then what it holds, picked as a package’s are' }),
    'an own type with a list inside (phase 4.2)': onCanvas({ only: [P.lunch], focus: P.lunch, change: withSupplier, card: SUPPLIER_CARD.id, note: 'its products under their kind (none first), each row its other values; the card open on the plane with the same rows' }),
    'an own type’s list compared with ideas (D-538)': onCanvas({ only: [P.lunch], focus: P.lunch, change: withCompared, card: SUPPLIER_CARD.id, note: 'Croissant says `≈` the idea it matches; open, a row picks one of the ideas on its plane' }),
    'a card a list’s row is matched to (D-538)': onCanvas({ only: [P.lunch], focus: P.lunch, change: withCompared, card: comparedIdea(PAZAR).id, note: '`matched by`: Bakery Lenz · Croissant under tied to, `×` unmatches it' }),
    'a list’s row of a kind no longer offered': onCanvas({ only: [P.lunch], focus: P.lunch, change: withDeadKind, card: SUPPLIER_CARD.id, note: 'Gouda under DAIRY, a kind its type dropped: still listed, opened and deleted' }),
    'an own type with a plan (D-523)': onCanvas({ only: [P.product], focus: P.product, change: withPlanned, card: PROJECT_CARD.id, note: 'its plan as a feature’s, then its own fields; who it is for' }),
    'an own type with a plan: what backs it (D-538)': onCanvas({ only: [P.product], focus: P.product, change: withBacked, card: PROJECT_CARD.id, then: async () => { await new Promise((r) => setTimeout(r, 500)); [...document.querySelectorAll<HTMLElement>('[data-learn="card-panel"] h3')].find((h) => h.textContent?.toLowerCase().includes('what backs it'))?.scrollIntoView({ block: 'start' }) }, note: 'the idea linked to it and the problem it solves, with their status; its confidence by the one rule, as a feature’s' }),
    'an own type like a problem (D-525)': onCanvas({ only: [P.product], focus: P.product, change: withAlike, card: HEADACHE_CARD.id, note: 'its status and evidence as a problem’s; ideas that solve it, in the Add row' }),
    'an own type like a competitor (D-525)': onCanvas({ only: [P.product], focus: P.product, change: withAlike, card: SUBSTITUTE_CARD.id, note: 'its features by category, one ≈ ours, then its own list' }),
    'an own type others are for (D-523)': onCanvas({ only: [P.product], focus: P.product, change: withPlanned, card: SEGMENT_CARD.id, note: 'what is tagged for it, `tag a card` in the Add row' }),
    'several selected': onCanvas({ only: [P.lunch], focus: P.lunch, cards: ['r-greasy', 'r-break', 'r-same'], note: '`3 selected`: line up, space out, tag, package' }),
  },
})
