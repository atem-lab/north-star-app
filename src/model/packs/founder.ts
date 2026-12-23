// The Founder pack (D-499): the six card types North Star started with, written as data in the format every type uses
// (cardTypes.ts). Fixed for now: no workspace changes them. Each line holds what the app does with that type today
// (D-007, D-045, D-137, D-145, D-164, D-221, D-226, D-239, D-271); a unit test (cardTypes.test.ts) holds it to the
// constants the app still reads until phase 1's later steps move them here.
import type { CardTypeDef } from '../cardTypes'
import { FEATURE_EFFORTS, FEATURE_IMPACTS, FEATURE_PRIORITIES, FEATURE_STATUSES, VALIDATIONS } from '../cardValues'
import { FOR } from '../edges'

const status = { key: 'validation', label: 'status', kind: 'choice', options: VALIDATIONS } as const
const impact = { key: 'impact', label: 'impact', kind: 'choice', options: FEATURE_IMPACTS } as const
const effort = { key: 'effort', label: 'effort', kind: 'choice', options: FEATURE_EFFORTS } as const
const none = { status: false, parts: false, holds: false, plan: false, tags: true }
// Parts of its own type (D-226): a sub-problem, a narrower idea or segment, a feature's part; shown in `parts`.
const ownParts = (t: CardTypeDef['id']) => ({ take: [{ kinds: ['part-of'], other: t }] }) as const
// What every one of the six shares: kept in its own collection (its plural), titled and noted in `title` and `body`.
const base = (id: CardTypeDef['id'], plural: string) =>
  ({ id, name: id, plural, tone: `var(--type-${id})`, fixed: true, collection: plural, titleKey: 'title', notesKey: 'body', lists: [], otherLinks: 'other links' }) as const
// Where a tested card is (D-536): a hypothesis not started, being tested under way, validated done, invalidated stopped.
export const TESTED_STAGE = { key: 'validation', values: [{ value: 'hypothesis', means: 'todo' }, { value: 'testing', means: 'going' }, { value: 'validated', means: 'done' }, { value: 'invalidated', means: 'stopped' }] } as const
// A type tested with evidence (D-137): customers, problems, ideas. Its status on top, then evidence and its parts.
const tested = {
  fields: [status],
  abilities: { ...none, status: true, parts: true },
  face: { head: 'validation', rows: [], foot: [] },
  stage: TESTED_STAGE,
} as const
const testedPanel = (id: CardTypeDef['id']) => [ownParts(id), 'status', 'evidence', 'parts'] as const
// Tagged for a customer (D-044): the link a card draws to one, and its section.
const forCustomer = (from: CardTypeDef['id']) => ({ from, kind: FOR, to: 'customer', here: 'for', there: 'tagged for them' }) as const
const forSection = { links: 'for', match: [{ kinds: [FOR], dir: 'out' }], add: { label: 'customer', types: ['customer'], kind: FOR, from: 'me' } } as const

export const FOUNDER_PACK: readonly CardTypeDef[] = [
  {
    ...base('customer', 'customers'),
    ...tested,
    icon: 'people',
    letter: 'c',
    code: 'c',
    meaning: 'A group of people with the same need: who we build for. Problems, ideas, features and competitors are tagged for them with a `for` link.',
    role: 'who',
    placeholder: 'Who are they?',
    notesHint: 'What do they do all day?',
    panel: [
      ...testedPanel('customer'),
      { links: 'tagged for them', match: [{ kinds: [FOR], dir: 'in' }], add: { label: 'tag a card', types: ['problem', 'idea', 'feature', 'competitor'], kind: FOR, from: 'other' } },
    ],
    otherLinks: 'links',
    relations: [],
  },
  {
    ...base('problem', 'problems'),
    ...tested,
    icon: 'warn',
    letter: 'r',
    code: 'p',
    meaning: 'Something that hurts a customer, often enough that they would pay to make it stop.',
    role: 'pain',
    placeholder: 'What hurts?',
    notesHint: 'How often, and what does it cost them?',
    panel: [
      ...testedPanel('problem'),
      forSection,
      {
        links: 'solved by · competed for',
        match: [{ kinds: ['solves'], dir: 'in' }, { kinds: ['competes-with'] }],
        add: { label: 'idea that solves it', types: ['idea'], kind: 'solves', from: 'other' },
      },
    ],
    relations: [{ ...forCustomer('problem'), expected: true }],
  },
  {
    ...base('competitor', 'competitors'),
    icon: 'flag',
    letter: 'o',
    code: 'r',
    meaning: 'Someone else who solves the same problem today, a company or a workaround, with the features they offer and where they sell.',
    role: 'rival',
    titleKey: 'name',
    notesKey: 'notes',
    placeholder: 'Who else does it?',
    notesHint: 'What stands out about them?',
    fields: [
      { key: 'regions', label: 'regions', kind: 'choices' },
      { key: 'description', label: 'what they do', kind: 'long' },
      { key: 'audience', label: 'for whom', kind: 'text' },
      { key: 'pricing', label: 'price', kind: 'text' },
      { key: 'url', label: 'site', kind: 'link' },
    ],
    lists: [{ key: 'features', label: 'features', one: 'feature', many: 'features', groupBy: 'category', matches: 'feature', onFace: true }],
    abilities: { ...none },
    face: { head: 'regions', rows: [], foot: [] },
    panel: [
      'profile',
      'list:features',
      { links: 'competes for', match: [{ kinds: ['competes-with'] }], add: { label: 'problem or idea', types: ['problem', 'idea'], kind: 'competes-with', from: 'me' } },
    ],
    relations: [
      { from: 'competitor', kind: 'competes-with', to: 'problem', here: 'competes for', there: 'competed for' },
      { from: 'competitor', kind: 'competes-with', to: 'idea', here: 'competes for', there: 'competed for' },
      forCustomer('competitor'),
    ],
  },
  {
    ...base('idea', 'ideas'),
    ...tested,
    icon: 'bulb',
    letter: 'i',
    code: 'i',
    meaning: 'A way we could solve a problem: a bet until evidence backs it.',
    role: 'bet',
    placeholder: "What's the thought?",
    notesHint: "What's the thought behind it?",
    panel: [
      ...testedPanel('idea'),
      { links: 'solves', match: [{ kinds: ['solves'], dir: 'out' }], add: { label: 'problem', types: ['problem'], kind: 'solves', from: 'me' } },
      { links: 'features', match: [{ not: [FOR], other: 'feature' }], add: { label: 'feature', types: ['feature'], kind: 'inspired-by', from: 'other' }, count: true },
      forSection,
    ],
    relations: [
      { from: 'idea', kind: 'solves', to: 'problem', here: 'solves', there: 'solved by', expected: true },
      forCustomer('idea'),
    ],
  },
  {
    ...base('feature', 'features'),
    icon: 'box',
    letter: 'f',
    code: 'f',
    meaning: 'One thing we would build, resting on an idea, with its priority, status, impact and effort, and the must-haves it is judged on.',
    role: 'build',
    placeholder: 'What does it do?',
    notesHint: 'What does it do, and for whom?',
    fields: [
      { key: 'priority', label: 'priority', kind: 'choice', options: FEATURE_PRIORITIES },
      { key: 'status', label: 'status', kind: 'choice', options: FEATURE_STATUSES },
      impact,
      effort,
    ],
    lists: [{ key: 'criteria', label: 'judged on', one: 'must-have', many: 'must-haves', scored: true, onFace: false }],
    abilities: { ...none, parts: true, plan: true },
    face: { head: 'priority', rows: [], foot: ['status', 'impact', 'effort'], looks: { status: 'word' } },
    // Where a feature is (D-536): an idea or planned not started, building under way, shipped done.
    stage: { key: 'status', values: [{ value: 'idea', means: 'todo' }, { value: 'planned', means: 'todo' }, { value: 'building', means: 'going' }, { value: 'shipped', means: 'done' }] },
    panel: [
      ownParts('feature'),
      { section: 'plan', fields: ['priority', 'status', 'impact', 'effort'] },
      'parts',
      'list:criteria',
      'restsOn',
      { take: [{ not: [FOR], other: 'idea' }] },
      { ...forSection, links: 'for · matched by', matched: true },
    ],
    relations: [
      { from: 'feature', kind: 'inspired-by', to: 'idea', here: 'rests on', there: 'features', expected: true },
      forCustomer('feature'),
    ],
  },
  {
    ...base('package', 'packages'),
    icon: 'stack',
    letter: 'k',
    code: 'k',
    meaning: 'Cards gathered into one bet or one piece of work, judged together: made from a selection, never from `+`.',
    role: 'group',
    placeholder: 'What does this piece deliver?',
    notesHint: 'What it delivers, and what it bets on.',
    fields: [impact, effort],
    abilities: { ...none, holds: true, plan: true },
    face: { rows: [], foot: [] },
    panel: [{ section: 'rating', fields: ['impact', 'effort'] }, 'holds'],
    relations: [forCustomer('package')],
  },
]
