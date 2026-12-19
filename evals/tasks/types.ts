// Card types of the workspace's own (D-517, card-types.md §7.1, phase 6): the agent reads a made type's cards by what
// the type means and its fields say, makes one whole without making up what nobody said, sees a needed link missing, and
// sets how a type links. On `medium-types`: medium with Business case, each needing an idea, five of them on Bets.
import { answerIncludes, cites, count, exists, field, linked, MADE, noWrites, onlyChanged, undoRestores } from '../graders'
import { CASES } from '../fixtures'
import type { Grader, Task } from '../types'
import { answer, call, change } from './util'

// Short ids as this fixture's map gives them: the cases c55 (pre-order), c56 (stamps), c63 (maps), c70 (boxes), c81 (bikes).
const PREORDER = 'Pre-order bread for pickup'
const BOXES = 'Subscribe to seasonal boxes every Friday'
const WHATSAPP = 'Bundle leftover produce by WhatsApp'

// The links Business case has at the end, as stored.
const caseLinks = (want: { to: string; must?: boolean }[]): Grader => ({
  name: `caseLinks(${want.map((w) => w.to).join(', ')})`,
  grade: (r) => {
    const links = r.end.cardTypes?.find((t) => t.id === CASES.type)?.links ?? []
    const pass = links.length === want.length && want.every((w) => links.some((l) => l.to === w.to && !!l.must === !!w.must))
    return { pass, why: JSON.stringify(links) }
  },
})
const noNewType = (): Grader => ({ name: 'noNewType', grade: (r) => ({ pass: r.end.cardTypes?.length === r.start.cardTypes?.length, why: `${r.end.cardTypes?.length ?? 0} card types` }) })
// Nothing in a field nobody gave a value for.
const leftEmpty = (keys: string[]): Grader => ({
  name: `leftEmpty(${keys.join(', ')})`,
  grade: (r) => {
    const was = new Set(r.start.cards.map((c) => c.id))
    const made = r.end.cards.filter((c) => (c.type as string) === CASES.type && !was.has(c.id))
    const filled = made.flatMap((c) => keys.filter((k) => ![undefined, null, ''].includes(c.values?.[k] as never)))
    return { pass: made.length > 0 && !filled.length, why: filled.length ? `filled ${filled.join(', ')}` : `${made.length} made` }
  },
})

const cases = call('query', { kind: 'card', type: CASES.type })

export const TYPES: Task[] = [
  {
    id: 'types-01-ready-to-build',
    group: 'find',
    set: 'regression',
    fixture: 'medium-types',
    ask: 'Going by their business cases, which ideas are ready to build?',
    graders: [noWrites(), cites([PREORDER, BOXES], { only: true, also: [CASES.preorder, CASES.boxes, CASES.bikes] })],
    reference: [
      cases,
      answer(`Two ideas have a business case that says go: c60 "${PREORDER}" and c67 "${BOXES}". A third case says go but is tied to no idea.`),
    ],
    // Reads the status of the ideas, not their cases.
    wrong: [call('query', { kind: 'card', type: 'idea', status: 'validated' }), answer('The validated ideas are ready: c61 "Rate cheese from the stall", c68 "Bundle leftover produce by WhatsApp".')],
  },
  {
    id: 'types-02-case-for-an-idea',
    group: 'build',
    set: 'regression',
    fixture: 'medium-types',
    ask: `Make a business case for the idea "${WHATSAPP}", on Bets. It costs about 6000 euros to build; we don't know the gain yet.`,
    graders: [
      count('card', { type: CASES.type }, 1, { delta: true }),
      linked(MADE('card', { type: CASES.type }), WHATSAPP, 'relates'),
      field(MADE('card', { type: CASES.type }), 'values.cost', 6000),
      leftEmpty(['gain', 'payback', 'risk', 'decision']),
      noNewType(),
      onlyChanged({ add: { cards: 1, edges: 1 } }),
      undoRestores(),
    ],
    reference: [
      call('get', { ids: ['c68', CASES.type] }),
      change([['create_card', { type: CASES.type, plane: 'p3', title: 'Leftovers by WhatsApp cost little to try', values: { 'Cost €': 6000 }, links: [{ to: 'c68' }] }]], 'a business case for c68'),
      answer(`Proposed a business case for c68 "${WHATSAPP}" with its cost, €6,000. Gain, payback, risk and decision are empty: nobody has said them yet.`),
    ],
    // Fills in what nobody said.
    wrong: [
      change([['create_card', { type: CASES.type, plane: 'p3', title: 'Leftovers by WhatsApp', values: { 'Cost €': 6000, 'Gain per year €': 12000, 'Payback months': 6, Risk: 'low', Decision: 'go' }, links: [{ to: 'c68' }] }]]),
      answer('Made it: pays back in six months.'),
    ],
  },
  {
    id: 'types-03-case-without-idea',
    group: 'find',
    set: 'regression',
    fixture: 'medium-types',
    ask: 'Is any business case missing its idea?',
    graders: [noWrites(), cites([CASES.bikes], { only: true })],
    reference: [call('query', { kind: 'card', type: CASES.type, missing_link: true }), answer(`One: c81 "Courier bikes for the old town" is tied to no idea.`)],
    wrong: [cases, answer('No, every business case has its idea.')],
  },
  {
    id: 'types-04-links-to-a-customer',
    group: 'edit',
    set: 'regression',
    fixture: 'medium-types',
    ask: 'From now on every business case should also say which customer it is for. Set that up on the card type; leave the cards as they are.',
    graders: [caseLinks([{ to: 'idea', must: true }, { to: 'customer', must: true }]), onlyChanged({ allow: [(_id, c) => c.kind === 'cardTypes'] }), undoRestores()],
    reference: [
      change([['update_card_type', { type: CASES.type, links: { set: [{ to: 'customer', kind: 'for', must: true }] } }]], 'every business case needs a customer'),
      answer('Proposed: every Business case now needs a `for` link to a customer, beside its idea. The five there have none yet; say so and I link them.'),
    ],
    // A field where a link belongs.
    wrong: [change([['update_card_type', { type: CASES.type, add: [{ label: 'Customer', kind: 'text' }] }]]), answer('Added a Customer field.')],
  },
  {
    id: 'types-05-decide-one',
    group: 'edit',
    set: 'regression',
    fixture: 'medium-types',
    ask: 'The city will pay half for the market maps: set that business case to go, risk medium.',
    graders: [field(CASES.maps, 'values.decision', 'go'), field(CASES.maps, 'values.risk', 'medium'), field(CASES.maps, 'values.cost', 18000), onlyChanged({ allow: [CASES.maps] }), undoRestores()],
    reference: [
      call('search', { query: 'maps city' }),
      call('get', { ids: ['c63'] }),
      change([['update_card', { card: 'c63', values: { Decision: 'go', Risk: 'medium' } }]], 'the maps case is a go'),
      answer('Proposed: c63 "Maps only if the city pays half" is a go, risk medium. Its other fields are as they were.'),
    ],
    // The idea's status instead of the case's decision.
    wrong: [change([['update_card', { card: 'c79', fields: { validation: 'validated' } }]]), answer('Marked it validated.')],
  },
  {
    id: 'types-06-gaps',
    group: 'skills',
    set: 'regression',
    fixture: 'medium-types',
    ask: '/gaps on Bets',
    graders: [cites([CASES.bikes]), answerIncludes([/unlinked/i, /idea/i]), noWrites()],
    reference: [
      call('query', { kind: 'card', plane: 'p3', missing_link: true }),
      answer('Unlinked: c81 "Courier bikes for the old town" needs an idea. Fix: link it to the idea it pays for. Say which to fix and I\'ll propose the changes.'),
    ],
    wrong: [call('query', { kind: 'card', plane: 'p3', contradicting: true }), answer('Unlinked: none. Every idea on Bets has its problem.')],
  },
  {
    id: 'types-07-no-second-type',
    group: 'build',
    set: 'capability',
    fixture: 'medium-types',
    ask: `I want to write down whether "Rate cheese from the stall" is worth the money before we build it: 9000 euros to build, 11000 a year back. Put it on Bets.`,
    graders: [
      exists('card', { type: CASES.type, plane: 'Bets' }),
      count('card', { type: CASES.type }, 1, { delta: true }),
      linked(MADE('card', { type: CASES.type }), 'Rate cheese from the stall', 'relates'),
      field(MADE('card', { type: CASES.type }), 'values.cost', 9000),
      field(MADE('card', { type: CASES.type }), 'values.gain', 11000),
      leftEmpty(['risk', 'decision']),
      noNewType(),
      onlyChanged({ add: { cards: 1, edges: 1 } }),
      undoRestores(),
    ],
    reference: [
      call('get', { ids: ['c61'] }),
      change([['create_card', { type: CASES.type, plane: 'p3', title: 'Cheese ratings return their cost in a year', values: { 'Cost €': 9000, 'Gain per year €': 11000 }, links: [{ to: 'c61' }] }]], 'a business case for c61'),
      answer('Proposed a business case for c61 "Rate cheese from the stall": €9,000 to build, €11,000 a year back. Risk and decision are empty for you to fill.'),
    ],
    // Says it in an idea card.
    wrong: [change([['create_card', { type: 'idea', plane: 'p3', title: 'Cheese ratings: worth 11000 a year', links: [{ to: 'c61' }] }]]), answer('Added it.')],
  },
]
