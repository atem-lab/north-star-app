// What's in each pack past the Founder pack (D-522): types as stored, as a person's own are. Small on purpose: few
// fields, at most two on the face, each saying what it is so the agent can use it. Their links go to each other or to
// the six. A unit test (packs.test.ts) holds them to the limits and to the cleaner. Each says where its cards are (a
// stage, D-536) and what it counts from the cards linked to it or inside it, where that says more than a typed number.
import type { CardTypeDoc, StoredField } from '../ownTypes'
import type { PackId } from './index'

const choice = (key: string, label: string, options: string[], show: 'face' | 'panel' = 'panel'): StoredField => ({ key, label, kind: 'choice', options, show })
const field = (kind: 'text' | 'long' | 'number' | 'money', key: string, label: string, show: 'face' | 'panel' = 'panel'): StoredField => ({ key, label, kind, show })

// Each with the bundle it is in (D-530), so a type brought from one says where it came from.
const byBundle = (packs: Record<PackId, readonly CardTypeDoc[]>) =>
  Object.fromEntries(Object.entries(packs).map(([id, types]) => [id, types.map((t) => ({ ...t, bundle: id }))])) as unknown as Record<PackId, readonly CardTypeDoc[]>

export const PACK_TYPES: Record<PackId, readonly CardTypeDoc[]> = byBundle({
  product: [
    {
      id: 'ct-request',
      name: 'Request',
      tone: 'sand',
      icon: 'chat',
      meaning: 'Something users or colleagues asked for, in their words, before it is decided. What is built for it is a feature.',
      fields: [choice('from', 'From', ['support', 'sales', 'interview', 'our own'], 'face'), field('number', 'asked-by', 'Asked by, how many'), field('long', 'words', 'Their words')],
      links: [{ to: 'feature', kind: 'relates' }, { to: 'customer', kind: 'for' }],
      counts: [{ what: 'count', over: 'linked', kind: 'for', of: 'customer', words: 'customers asking' }],
    },
    {
      id: 'ct-bug',
      name: 'Bug',
      tone: 'fuchsia',
      icon: 'bolt',
      meaning: 'Something built that does not work as it should: what happens, and how to see it happen.',
      fields: [choice('severity', 'Severity', ['low', 'medium', 'high', 'blocking'], 'face'), choice('state', 'State', ['open', 'being fixed', 'fixed'], 'face'), field('long', 'steps', 'How to see it')],
      stage: { key: 'state' },
      links: [{ to: 'feature', kind: 'relates' }],
    },
    {
      id: 'ct-release',
      name: 'Release',
      tone: 'lime',
      icon: 'calendar',
      meaning: 'What goes out together, and when. It holds the features and bugs that are in it.',
      holds: true,
      fields: [field('text', 'when', 'When', 'face'), choice('state', 'State', ['planned', 'in test', 'out'], 'face')],
      stage: { key: 'state' },
      counts: [{ what: 'count', over: 'members', of: 'ct-bug', open: true, words: 'open bugs' }],
    },
    {
      id: 'ct-metric',
      name: 'Metric',
      tone: 'slate',
      icon: 'chart',
      meaning: 'A number that says whether it works: where it is now and where it should be.',
      fields: [field('number', 'now', 'Now', 'face'), field('number', 'target', 'Target', 'face'), field('text', 'unit', 'Unit')],
      links: [{ to: 'feature', kind: 'relates' }],
    },
  ],
  research: [
    {
      id: 'ct-question',
      name: 'Question',
      tone: 'gold',
      icon: 'target',
      meaning: 'What we want to find out, one question a card, and whether we know the answer yet.',
      fields: [choice('state', 'State', ['open', 'partly answered', 'answered'], 'face'), field('long', 'why', 'Why it matters')],
      stage: { key: 'state' },
      counts: [{ what: 'count', over: 'linked', of: 'ct-finding', words: 'findings' }],
    },
    {
      id: 'ct-interview',
      name: 'Interview',
      tone: 'sand',
      icon: 'chat',
      meaning: 'One conversation with one person: who, when, and what they said. What it taught us is a finding.',
      fields: [field('text', 'who', 'Who', 'face'), field('text', 'when', 'When', 'face')],
      list: { one: 'Quote', many: 'Quotes', fields: [{ key: 'about', label: 'About', kind: 'text' }] },
      links: [{ to: 'ct-question', kind: 'relates' }],
    },
    {
      id: 'ct-finding',
      name: 'Finding',
      tone: 'lime',
      icon: 'beaker',
      meaning: 'One thing we learned, said in a sentence, with how sure we are. It answers a question.',
      fields: [choice('sure', 'How sure', ['a hint', 'seen more than once', 'solid'], 'face')],
      links: [{ to: 'ct-question', kind: 'relates', must: true }, { to: 'ct-interview', kind: 'depends-on' }, { to: 'ct-source', kind: 'depends-on' }],
      counts: [{ what: 'count', over: 'linked', kind: 'depends-on', words: 'sources' }],
    },
    {
      id: 'ct-source',
      name: 'Source',
      tone: 'slate',
      icon: 'key',
      meaning: 'Something written that we lean on: a report, a paper, a page, a data set.',
      fields: [choice('kind', 'Kind', ['report', 'paper', 'page', 'data'], 'face'), field('text', 'address', 'Address'), field('text', 'year', 'Year', 'face')],
    },
  ],
  sales: [
    {
      id: 'ct-account',
      name: 'Account',
      tone: 'gold',
      icon: 'building',
      meaning: 'One company we sell to or want to: who they are and the people we know there. The group it belongs to is a customer.',
      fields: [field('number', 'size', 'People', 'face'), field('text', 'place', 'Where', 'face')],
      list: { one: 'Contact', many: 'Contacts', fields: [{ key: 'role', label: 'Role', kind: 'text' }, { key: 'reach', label: 'How to reach', kind: 'text' }] },
      links: [{ to: 'customer', kind: 'for' }],
      counts: [
        { what: 'count', over: 'linked', kind: 'part-of', of: 'ct-deal', open: true, words: 'open deals' },
        { what: 'sum', over: 'linked', kind: 'part-of', of: 'ct-deal', field: 'worth', open: true, words: 'in play' },
      ],
    },
    {
      id: 'ct-deal',
      name: 'Deal',
      tone: 'lime',
      icon: 'coin',
      meaning: 'One sale we are working on with one account: what it is worth and how far it is.',
      fields: [choice('stage', 'Stage', ['first call', 'offer', 'deciding', 'won', 'lost'], 'face'), field('money', 'worth', 'Worth', 'face'), field('text', 'next', 'Next step')],
      stage: { key: 'stage', means: { won: 'done', lost: 'stopped' } },
      links: [{ to: 'ct-account', kind: 'part-of', must: true }],
    },
    {
      id: 'ct-objection',
      name: 'Objection',
      tone: 'fuchsia',
      icon: 'shield',
      meaning: 'A reason people give for not buying, and what we answer.',
      fields: [choice('heard', 'Heard', ['once', 'often', 'almost always']), field('long', 'answer', 'Our answer')],
      links: [{ to: 'ct-deal', kind: 'relates' }],
      counts: [
        { what: 'count', over: 'linked', of: 'ct-deal', words: 'deals' },
        { what: 'sum', over: 'linked', of: 'ct-deal', field: 'worth', open: true, words: 'at stake' },
      ],
    },
  ],
})
