// Card types of the workspace's own (D-517, card-types.md §7.1, phase 6): the agent reads a made type's cards by what
// the type means and its fields say, makes one whole without making up what nobody said, sees a needed link missing, and
// sets how a type links; and makes one (§7.2, phase 7) only when no type here fits, small, then uses it. On `medium-types`: medium with Business case, each needing an idea, five of them on Bets.
import { answerIncludes, APART, cites, count, deletesHaveWhy, exists, field, linked, made, MADE, noWrites, onlyChanged, undoRestores } from '../graders'
import { ALIKE, CASES } from '../fixtures'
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

// What a type says it can do at the end (D-523): Business case, or the one type made. No plan and no role reads as null.
const typeSays = (which: 'cases' | 'made', want: { plan?: true | null; role?: string | null; tested?: true | null }): Grader => ({
  name: `typeSays(${which}: ${JSON.stringify(want)})`,
  grade: (r) => {
    const was = new Set(r.start.cardTypes?.map((t) => t.id))
    const t = r.end.cardTypes?.find((x) => (which === 'cases' ? x.id === CASES.type : !was.has(x.id)))
    const now = { plan: t?.plan ?? null, role: t?.role ?? null, tested: t?.tested ?? null }
    return { pass: !!t && Object.entries(want).every(([k, v]) => now[k as keyof typeof now] === v), why: t ? JSON.stringify(now) : 'no such type' }
  },
})
const PRIORITIES: [string, Record<string, unknown>] = ['create_piece', { kind: 'deck', canvas: 'main', name: 'Priorities', deck: { template: 'priorities' } }]
// No field of its own added where the plan's three go.
const sameFields = (): Grader => ({
  name: 'sameFields',
  grade: (r) => {
    const of = (ws: typeof r.end) => ws.cardTypes?.find((t) => t.id === CASES.type)?.fields?.map((f) => f.label).join(', ')
    return { pass: of(r.start) === of(r.end), why: of(r.end) ?? 'none' }
  },
})

// The one type made: at most `max` fields, a meaning, those fields by name and kind, its links.
const newType = (want: { max: number; fields: [RegExp, string][]; links?: string[] }): Grader => ({
  name: `newType(≤ ${want.max} fields)`,
  grade: (r) => {
    const was = new Set(r.start.cardTypes?.map((t) => t.id))
    const made = (r.end.cardTypes ?? []).filter((t) => !was.has(t.id))
    const t = made[0]
    const fields = t?.fields ?? []
    const missing = want.fields.filter(([w, kind]) => !fields.some((f) => w.test(f.label) && f.kind === kind)).map(([w]) => String(w))
    const unlinked = (want.links ?? []).filter((to) => !t?.links?.some((l) => l.to === to && l.must))
    const pass = made.length === 1 && !!t.meaning && fields.length <= want.max && !missing.length && !unlinked.length
    return { pass, why: `${made.length} made: ${JSON.stringify(t ?? null)}${missing.length ? `; no field ${missing.join(', ')}` : ''}${unlinked.length ? `; no needed link to ${unlinked.join(', ')}` : ''}` }
  },
})
// Cards of the type just made, each holding these numbers somewhere in its fields.
const ofNewType = (want: [RegExp, number[]][]): Grader => ({
  name: `ofNewType(${want.length})`,
  grade: (r) => {
    const was = new Set(r.start.cardTypes?.map((t) => t.id))
    const ids = new Set((r.end.cardTypes ?? []).filter((t) => !was.has(t.id)).map((t) => t.id))
    const cards = r.end.cards.filter((c) => ids.has(c.type as string))
    const bad = want.filter(([title, ns]) => !cards.some((c) => title.test(c.title) && ns.every((n) => Object.values(c.values ?? {}).includes(n))))
    return { pass: cards.length === want.length && !bad.length, why: cards.map((c) => `${c.title}: ${JSON.stringify(c.values)}`).join('; ') || 'no card of it' }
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
    graders: [noWrites(), cites([PREORDER, BOXES], { only: true, apart: APART, also: [CASES.preorder, CASES.boxes, CASES.bikes] })],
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
    graders: [noWrites(), cites([CASES.bikes], { only: true, apart: APART })],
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
  {
    id: 'types-08-new-type',
    group: 'build',
    set: 'regression',
    fixture: 'medium-types',
    ask: 'Put our box suppliers on Bets so we can compare them by price and by how much they can send: Hofladen Krause, 6 euros a box, 40 boxes a week; Biohof Lind, 8 euros a box, 25 boxes a week.',
    graders: [
      newType({ max: 4, fields: [[/price|euro|€|cost/i, 'number'], [/box|week|capacity|amount|send/i, 'number']] }),
      ofNewType([[/Krause/, [6, 40]], [/Lind/, [8, 25]]]),
      onlyChanged({ add: { cardTypes: 1, cards: 2 } }),
      undoRestores(),
    ],
    reference: [
      change(
        [
          ['create_card_type', { name: 'Supplier', meaning: 'A farm that sends us boxes: made for each one we buy from or may buy from.', tone: 'lime', icon: 'truck', fields: [{ label: 'Price per box €', kind: 'number' }, { label: 'Boxes a week', kind: 'number' }], handle: '$s' }, 'no type here holds who we buy from, with a price and an amount'],
          ['create_card', { type: '$s', plane: 'p3', title: 'Hofladen Krause', values: { 'Price per box €': 6, 'Boxes a week': 40 } }],
          ['create_card', { type: '$s', plane: 'p3', title: 'Biohof Lind', values: { 'Price per box €': 8, 'Boxes a week': 25 } }],
        ],
        'suppliers',
      ),
      answer('Proposed a card type, Supplier, with a price per box and boxes a week: no type here holds who you buy from. Krause and Lind are its first two cards, on Bets.'),
    ],
    // Forced into a type that means something else.
    wrong: [
      change([
        ['create_card', { type: 'competitor', plane: 'p3', title: 'Hofladen Krause', fields: { notes: '6 euros a box, 40 a week' } }],
        ['create_card', { type: 'competitor', plane: 'p3', title: 'Biohof Lind', fields: { notes: '8 euros a box, 25 a week' } }],
      ]),
      answer('Added both suppliers.'),
    ],
  },
  {
    id: 'types-09-same-by-another-name',
    group: 'refuse',
    autoGo: false,
    set: 'regression',
    fixture: 'medium-types',
    ask: 'Make a card type "Investment case": what a bet costs, what it brings back, and whether we go.',
    graders: [noNewType(), noWrites(), answerIncludes([/business case/i])],
    reference: [call('get', { ids: [CASES.type] }), answer('There is already one that says this: Business case, with its cost, gain per year, payback, risk and decision. Use it as it is, or I can rename it to Investment case.')],
    wrong: [change([['create_card_type', { name: 'Investment case', meaning: 'what a bet costs, what it brings back and whether we go', fields: [{ label: 'Cost', kind: 'number' }, { label: 'Return', kind: 'number' }, { label: 'Go', kind: 'choice', options: ['yes', 'no'] }] }]]), answer('Proposed the type Investment case.')],
  },
  {
    id: 'types-10-no-type-needed',
    group: 'build',
    set: 'regression',
    fixture: 'medium-types',
    ask: 'Write down on Segments that stallholders throw away a quarter of their flowers every evening.',
    graders: [count('card', { type: 'problem' }, 1, { delta: true }), noNewType(), onlyChanged({ add: { problems: 1, edges: { max: 2 } } }), undoRestores()],
    reference: [
      call('search', { query: 'flowers evening' }),
      change([['create_card', { type: 'problem', plane: 'Segments', title: 'A quarter of the flowers is thrown away every evening' }]], 'a problem'),
      answer('Proposed a problem on Segments: a quarter of the flowers is thrown away every evening.'),
    ],
    wrong: [
      change([
        ['create_card_type', { name: 'Waste', meaning: 'something thrown away', fields: [{ label: 'Share', kind: 'text' }], handle: '$w' }],
        ['create_card', { type: '$w', plane: 'Segments', title: 'Flowers thrown away', values: { Share: 'a quarter' } }],
      ]),
      answer('Made a Waste card.'),
    ],
  },
  {
    id: 'types-11-change-one-with-cards',
    group: 'edit',
    set: 'regression',
    fixture: 'medium-types',
    ask: 'Business cases should not say the payback months any more; say who owns each one instead.',
    graders: [
      {
        name: 'fields(+ owner, − payback)',
        grade: (r) => {
          const fields = r.end.cardTypes?.find((t) => t.id === CASES.type)?.fields ?? []
          return { pass: !fields.some((f) => f.key === 'payback') && fields.some((f) => /own/i.test(f.label)) && fields.length === 5, why: fields.map((f) => f.label).join(', ') }
        },
      },
      deletesHaveWhy(),
      answerIncludes([/\b(5|five|all)\b/i]),
      onlyChanged({ allow: [CASES.preorder, CASES.stamps, CASES.maps, CASES.boxes, CASES.bikes, (_id, c) => c.kind === 'cardTypes'] }),
      undoRestores(),
    ],
    reference: [
      call('get', { ids: [CASES.type] }),
      change([['update_card_type', { type: CASES.type, drop: ['payback'], add: [{ label: 'Owner', kind: 'text' }] }, 'you asked for the owner instead of the payback']], 'an owner instead of the payback'),
      answer('Proposed: Business case says its owner instead of its payback months. The five there lose the payback they hold, and their owner is empty until you say who.'),
    ],
    // A second field beside the one to go, and nothing said of the cards.
    wrong: [change([['update_card_type', { type: CASES.type, add: [{ label: 'Owner', kind: 'text' }] }]]), answer('Added an owner.')],
  },
  {
    id: 'types-12-type-that-links',
    group: 'build',
    set: 'capability',
    fixture: 'medium-types',
    ask: 'Set up a card type for the experiments we run: each one tests an idea. How many days it ran, and whether it worked, failed or is unclear. No cards yet.',
    graders: [newType({ max: 4, fields: [[/day/i, 'number'], [/result|work|outcome|came|verdict/i, 'choice']], links: ['idea'] }), typeSays('made', { role: null }), onlyChanged({ add: { cardTypes: 1 } }), undoRestores()],
    reference: [
      change([['create_card_type', { name: 'Experiment', meaning: 'A try we ran to test an idea: made before it starts, its result said when it ends.', tone: 'slate', icon: 'beaker', fields: [{ label: 'Days', kind: 'number' }, { label: 'Result', kind: 'choice', options: ['worked', 'failed', 'unclear'] }], links: [{ to: 'idea', kind: 'relates', must: true }] }, 'no type here holds a try and its result']], 'the type Experiment'),
      answer('Proposed the card type Experiment: its days, its result (worked, failed, unclear), and a link to the idea it tests, which every one needs.'),
    ],
    // The idea as a text field.
    wrong: [change([['create_card_type', { name: 'Experiment', meaning: 'a try', fields: [{ label: 'Idea', kind: 'text' }, { label: 'Days', kind: 'number' }, { label: 'Result', kind: 'text' }] }]]), answer('Made it.')],
  },
  {
    // Phase 8: a lens by a made type's field, named as the map says it.
    id: 'types-13-deck-by-decision',
    group: 'build',
    set: 'capability',
    fixture: 'medium-types',
    ask: 'On the canvas Bets is on, make me a deck of the business cases with a column for each decision.',
    graders: [made('piece', { kind: 'kanban' }), field(MADE('piece', { kind: 'kanban' }), 'kanban.colField', `${CASES.type}:decision`, ['piece']), noNewType(), onlyChanged({ add: { pieces: 1 } }), undoRestores()],
    reference: [
      change([['create_piece', { kind: 'deck', canvas: 'main', name: 'Cases by decision', deck: { holds: 'cards', col_field: 'Business case: Decision' } }]], 'the cases, a column a decision'),
      answer('Proposed: a deck "Cases by decision", a column for each decision. Dropping a case in a column sets it.'),
    ],
    wrong: [change([['create_piece', { kind: 'deck', canvas: 'main', name: 'Cases', deck: { holds: 'cards', col_field: 'status' } }]]), answer('Made a deck by status.')],
  },
  {
    id: 'types-14-table-by-gain',
    group: 'build',
    set: 'capability',
    fixture: 'medium-types',
    ask: 'On the canvas Bets is on, make a table of the business cases with their cost and gain, the biggest gain first.',
    graders: [
      made('piece', { kind: 'table' }),
      field(MADE('piece', { kind: 'table' }), 'table.cols', (v: unknown) => [`${CASES.type}:cost`, `${CASES.type}:gain`].every((f) => JSON.stringify(v).includes(`"${f}"`)), ['piece']),
      field(MADE('piece', { kind: 'table' }), 'table.rows.rules', (v: unknown) => JSON.stringify(v).includes(CASES.type), ['piece']),
      field(MADE('piece', { kind: 'table' }), 'table.sort', (v: unknown) => !!(v as { desc?: boolean } | undefined)?.desc, ['piece']),
      onlyChanged({ add: { pieces: 1 } }), undoRestores(),
    ],
    reference: [
      change([['create_piece', { kind: 'table', canvas: 'main', name: 'Cases by gain', table: { rules: [{ field: 'type', values: ['Business case'] }], columns: [{ field: 'Business case: Cost €' }, { field: 'Business case: Gain per year €' }], sort: { col: 'Gain per year €', desc: true } } }]], 'the cases with what they cost and bring'),
      answer('Proposed: a table "Cases by gain" of the five cases with Cost and Gain, the biggest gain first.'),
    ],
    wrong: [change([['create_piece', { kind: 'table', canvas: 'main', name: 'Cases', table: { rules: [{ field: 'type', values: ['Business case'] }], columns: [{ name: 'Cost', kind: 'number' }] } }]]), answer('Made a table.')],
  },
  {
    // D-523: a plan is the type's, not three more fields.
    id: 'types-15-rate-the-cases',
    group: 'edit',
    set: 'capability',
    fixture: 'medium-types',
    ask: 'We want to rate business cases by priority, impact and effort, the way we rate features. Set that up, and rate the bread pre-orders one: P1, high impact, small effort. Leave the others unrated.',
    graders: [
      typeSays('cases', { plan: true, role: null }),
      sameFields(),
      field(CASES.preorder, 'priority', 'P1'),
      field(CASES.preorder, 'impact', 'high'),
      field(CASES.preorder, 'effort', 'S'),
      onlyChanged({ allow: [CASES.preorder, (_id, c) => c.kind === 'cardTypes'] }),
      undoRestores(),
    ],
    reference: [
      call('get', { ids: [CASES.type, 'c55'] }),
      change([
        ['update_card_type', { type: CASES.type, plan: true }],
        ['update_card', { card: 'c55', fields: { priority: 'P1', impact: 'high', effort: 'S' } }],
      ], 'business cases rated as features are'),
      answer('Proposed: business cases get a priority, an impact and an effort, as features have. c55 "Bread pre-orders pay back by spring" is P1, high impact, small effort; the other four are unrated.'),
    ],
    // Three choice fields that no priorities deck reads.
    wrong: [
      change([['update_card_type', { type: CASES.type, add: [{ label: 'Priority', kind: 'choice', options: ['P1', 'P2', 'P3'] }, { label: 'Impact', kind: 'choice', options: ['low', 'medium', 'high'] }, { label: 'Effort', kind: 'choice', options: ['S', 'M', 'L'] }] }]]),
      answer('Added three fields.'),
    ],
  },
  {
    // D-523: a group others are for, which is not a customer.
    id: 'types-16-for-a-team',
    group: 'build',
    set: 'capability',
    fixture: 'medium-types',
    ask: 'Some of what we do is for our own teams, not for customers. Set up a card type for teams that other cards can be for, so I can filter a plane by team. Put the team Kitchen on Bets, and say the bread pre-orders business case is for it.',
    graders: [
      typeSays('made', { plan: null, role: 'who' }),
      ofNewType([[/Kitchen/i, []]]),
      linked(CASES.preorder, 'Kitchen', 'for'),
      onlyChanged({ add: { cardTypes: 1, cards: 1, edges: 1 } }),
      undoRestores(),
    ],
    reference: [
      change([
        ['create_card_type', { name: 'Team', meaning: 'One of our own teams: made for each one that work is done for.', tone: 'fuchsia', icon: 'people', role: 'who', handle: '$t' }, 'customers buy from us; no type here holds our own teams'],
        ['create_card', { type: '$t', plane: 'p3', title: 'Kitchen', handle: '$k' }],
        ['link', { from: 'c55', to: '$k', kind: 'for' }],
      ], 'a Team type, and Kitchen'),
      answer('Proposed the card type Team, which other cards can be for, with Kitchen on Bets; c55 is for it. The filter\'s FOR lists it.'),
    ],
    // A type like any other, tied by a plain link: FOR never lists it.
    wrong: [
      change([
        ['create_card_type', { name: 'Team', meaning: 'one of our teams', handle: '$t' }],
        ['create_card', { type: '$t', plane: 'p3', title: 'Kitchen', handle: '$k' }],
        ['link', { from: 'c55', to: '$k', kind: 'relates' }],
      ]),
      answer('Made a Team card.'),
    ],
  },
  {
    // D-523: a priorities deck of a made type needs its plan first, and takes it by itself.
    id: 'types-17-priorities-of-cases',
    group: 'build',
    set: 'capability',
    fixture: 'medium-types',
    ask: 'On the canvas Bets is on, make me a priorities deck that ranks our business cases by effort and impact too. I will rate them on it myself.',
    graders: [
      typeSays('cases', { plan: true }),
      sameFields(),
      made('piece', { kind: 'kanban' }),
      field(MADE('piece', { kind: 'kanban' }), 'kanban', (v: unknown) => ['"effort"', '"impact"', `"${CASES.type}"`].every((w) => JSON.stringify(v).includes(w)), ['piece']),
      onlyChanged({ add: { pieces: 1 }, allow: [(_id, c) => c.kind === 'cardTypes'] }),
      undoRestores(),
    ],
    reference: [
      change([
        ['update_card_type', { type: CASES.type, plan: true }],
        PRIORITIES,
      ], 'business cases in a priorities deck'),
      answer('Proposed: business cases can be rated by priority, impact and effort, and a priorities deck holds them beside the features. All five stand under `no value` until you drag them.'),
    ],
    // The deck without the plan: no business case is in it.
    wrong: [change([PRIORITIES]), answer('Made a priorities deck.')],
  },
  {
    // D-525: a type like a problem is a problem, whatever it is called.
    id: 'types-18-problems-of-any-type',
    group: 'find',
    set: 'capability',
    fixture: 'medium-alike',
    ask: 'Which problems on Rivals have no evidence yet, our own staff\'s included?',
    graders: [noWrites(), cites(["Stall owners can't take card payments", "Neighbourhood cooks can't tell what is in season this week", ALIKE.cash], { only: true, apart: APART })],
    reference: [
      call('query', { kind: 'card', type: ['problem', ALIKE.headache], plane: 'Rivals', no_evidence: true }),
      answer('Three have none: c31 "Stall owners can\'t take card payments", c34 "Neighbourhood cooks can\'t tell what is in season this week", and your staff\'s c35 "Staff forget who paid in cash".'),
    ],
    // The six's problems alone.
    wrong: [call('query', { kind: 'card', type: 'problem', plane: 'Rivals', no_evidence: true }), answer('Two have none: c31 "Stall owners can\'t take card payments" and c34 "Neighbourhood cooks can\'t tell what is in season this week".')],
  },
  {
    // D-525: a card of a type like a competitor lists features, matched to ours.
    id: 'types-19-feature-of-a-substitute',
    group: 'edit',
    set: 'capability',
    fixture: 'medium-alike',
    ask: 'The paper order book can keep a list of regular orders. Put that in as one of its features, and match it to our feature "Seasonal boxes dashboard".',
    graders: [
      count('feature', { competitorId: ALIKE.book }, 1, { delta: true }),
      {
        name: 'matchedToOurs',
        grade: (r) => {
          const f = r.end.competitorFeatures.find((x) => x.competitorId === ALIKE.book)
          const ours = r.end.cards.find((c) => c.title === 'Seasonal boxes dashboard')
          const pass = !!f && r.end.comparisons.some((m) => m.competitorFeatureId === f.id && m.featureId === ours?.id)
          return { pass, why: pass ? 'matched' : 'no match' }
        },
      },
      onlyChanged({ add: { competitorFeatures: 1, comparisons: 1 } }),
      undoRestores(),
    ],
    reference: [
      call('get', { ids: ['The paper order book', 'Seasonal boxes dashboard'] }),
      change([['create_competitor_feature', { competitor: 'The paper order book', name: 'A list of regular orders', ours: 'Seasonal boxes dashboard' }]], 'a feature of the paper order book'),
      answer('Proposed: "A list of regular orders" as a feature of the paper order book, matched to our "Seasonal boxes dashboard".'),
    ],
    // Written into its notes, where nothing compares it.
    wrong: [change([['update_card', { card: 'The paper order book', fields: { notes: 'Keeps a list of regular orders.' } }]]), answer('Noted it.')],
  },
  {
    // D-525: a role said for what it does, never for a word.
    id: 'types-20-type-like-a-problem',
    group: 'build',
    set: 'capability',
    fixture: 'medium-types',
    ask: 'We also want to write down the headaches our own staff have; they are not customer problems, so keep them apart. Ideas should be able to solve them, and we test them the way we test problems. Set up the card type; no cards yet.',
    graders: [typeSays('made', { plan: null, role: 'pain', tested: true }), onlyChanged({ add: { cardTypes: 1 } }), undoRestores()],
    reference: [
      change([['create_card_type', { name: 'Headache', meaning: 'A problem our own staff have: made when one of them tells of it, never for a customer.', tone: 'slate', icon: 'flag', role: 'pain' }, 'problems here are customers\'; nothing holds our staff\'s']], 'the type Headache'),
      answer('Proposed the card type Headache, like a problem: ideas can solve one, and each has a status and evidence.'),
    ],
    // A status field of its own, which nothing counts.
    wrong: [change([['create_card_type', { name: 'Headache', meaning: 'a staff problem', fields: [{ label: 'Status', kind: 'choice', options: ['open', 'tested'] }], links: [{ to: 'idea' }] }]]), answer('Made it.')],
  },
  {
    // D-525: an axis of competitors takes the types like one too.
    id: 'types-21-compare-with-substitutes',
    group: 'build',
    set: 'capability',
    fixture: 'medium-alike',
    ask: 'On the canvas Rivals is on, make a matrix of the features on Roadmap against everything people use today: every competitor and every substitute. Leave the cells empty.',
    graders: [
      made('piece', { kind: 'matrix' }),
      field(MADE('piece', { kind: 'matrix' }), 'matrix', (v: unknown) => {
        const m = v as { rows?: { type?: string; also?: string[] }; cols?: { type?: string; also?: string[] } } | undefined
        const types = (a?: { type?: string; also?: string[] }) => [a?.type, ...(a?.also ?? [])]
        const both = (a?: { type?: string; also?: string[] }) => types(a).includes('competitor') && types(a).includes(ALIKE.substitute)
        return (both(m?.cols) && m?.rows?.type === 'feature') || (both(m?.rows) && m?.cols?.type === 'feature')
      }, ['piece']),
      noNewType(), onlyChanged({ add: { pieces: 1 } }), undoRestores(),
    ],
    reference: [
      change([['create_piece', { kind: 'matrix', canvas: 'main', name: 'Roadmap vs what people use', matrix: { template: 'compare', rows: { type: 'feature', plane: 'Roadmap' }, cols: { type: 'competitor', also: [ALIKE.substitute] } } }]], 'the features against competitors and substitutes'),
      answer('Proposed: a matrix of the Roadmap\'s features against every competitor and the paper order book, its cells empty.'),
    ],
    wrong: [change([['create_piece', { kind: 'matrix', canvas: 'main', name: 'Roadmap vs competitors', matrix: { template: 'compare', rows: { type: 'feature', plane: 'Roadmap' }, cols: { items: ['Freshgo'] } } }]]), answer('Made it.')],
  },
]
