// Every entity op in one list (S4, D-312; docs/specs/agent-actions.md): its name (snake_case, the naming rule there), the
// kind of thing it works on, one line for the model, its arguments (a JSON-schema-ish object, for the agent's tools
// later) and its builder. Plain data and functions: the agent's tools, validate's op names and onboarding read it.
// Later steps (S5–S8) add theirs.
//
// What S4 left for later steps: competitorFeatures.ts' dropCriterionScores is update_card since S7 (criteria taken off a
// feature take their matrix cells and comparison scores, src/ops/lens.ts' criterionCascade); S6 did places.ts'
// planeGoes and runOps (the plane delete is pieces.ts' pieceCascade).
//
// S5 (text.ts): every write in data/labels.ts is a wrapper (addLabel → create_text, updateLabel → update_text,
// deleteLabel → delete, moveMany → arrange). arrange's layouts (line up, space out: CardPanel's maths; grid, row,
// column, cluster, near; where) came with S9 (arrange.ts, model/layout.ts). The workspace's name and
// description (the project title's words, workspaces.ts) stay untracked writes, not ops. update_text's builder takes
// w, h, x, y (the UI's resize and drag go through it) but the model's schema leaves them out: moving is arrange, sizing
// is the resize op (S6). arrange carries folded parts, package members and section contents
// (model/cardInside.ts' carriedWith, model/textPlace.ts' sectionHolds); the UI's moveMany passes exact spots with
// carry: false, having found them itself.
import { CARD_TYPES } from '../model/cards'
import { VALIDATIONS, FEATURE_PRIORITIES, FEATURE_STATUSES, FEATURE_IMPACTS, FEATURE_EFFORTS } from '../model/cards'
import { EVIDENCE_KINDS, AVAILABILITIES, STANCES, BOX_TONES, DOC_VIEWS } from '../model/shapes'
import { project } from './project'
import { withTypesOf } from '../model/fromDocs'
import { createCard, createPackage, duplicate, updateCard } from './cards'
import { createCardType, deleteCardType, updateCardType } from './cardTypes'
import { createListRow, updateListRow } from './listRows'
import { changeCardType } from './retype'
import { createBlockCanvas } from './blockCanvas'
import { FACE_LOOKS } from '../model/faceLooks'
import { FIELD_PLACES, OWN_FIELD_KINDS, OWN_ROLES, OWN_TONES, PLAN_KEYS, TYPE_ICONS } from '../model/ownTypes'
import { EDGE_KINDS, link, unlink, updateLink } from './edges'
import { createEvidence, updateEvidence } from './evidence'
import { createCompetitorFeature, updateCompetitorFeature } from './features'
import { placeOn, takeOff } from './places'
import { createText, HEADING_SIZES, TEXT_KINDS, TEXT_SCALES, updateText } from './text'
import { createCanvas, createPiece, moveCanvas, moveToCanvas, PIECE_KINDS, piecesOff, piecesOnPlan, rename, resize, updatePiece } from './pieces'
import { deleteAny } from './delete'
import { arrangeAny, GROUP_KEYS, LAYOUTS, SIDES } from './arrange'
import { MATRIX_TEMPLATES, SCALE_KEYS, updateMatrix } from './matrix'
import { TABLE_TEMPLATES, updateTable } from './table'
import { axisAdd, axisRemove, axisUpdate, updateCell } from './lens'
import { CARD_TYPES as TYPES5 } from '../model/cards'
import { CELL_KINDS, CONFIDENCES, FIELDS, OWN_KINDS, TONES, TOTALS_AS, TOTALS_AT } from '../model/shapes'
import { RULE_FIELDS } from '../model/source'
import { LABEL_COLORS } from '../model/labels'
import { createTask, moveTask, PRIORITIES, updateTask } from './tasks'
import { columnById, createDeckColumn, DECK_TEMPLATES, LANES, moveDeckColumn, TIMELINE_ROWS_SAID, updateDeck, updateDeckColumn, updateTimeline } from './deck'
import { CARD_FIELDS } from '../model/shapes'
import type { OpCtx, Plan } from './types'
import { refuse } from './util'
import { updateNotes } from './notes'
import { mergeCards } from './merge'
import { createDocument } from './document'

// A JSON-schema-ish description: enough for a tool definition, not a validator (validate is the validator).
export type ArgSchema = { type?: string | string[]; anyOf?: ArgSchema[]; description?: string; enum?: readonly (string | number)[]; items?: ArgSchema; properties?: Record<string, ArgSchema>; required?: string[] }

export type OpDef = {
  name: string
  kind: 'card' | 'link' | 'evidence' | 'feature' | 'place' | 'package' | 'text' | 'piece' | 'canvas' | 'matrix' | 'table' | 'lens' | 'task' | 'deck' | 'timeline' | 'notes' | 'document' | 'any'
  summary: string
  args: ArgSchema
  build: (ctx: OpCtx, args: any) => Plan
}

const s = (description?: string): ArgSchema => ({ type: 'string', ...(description ? { description } : {}) })
const n = (description?: string): ArgSchema => ({ type: 'number', ...(description ? { description } : {}) })
const b = (description?: string): ArgSchema => ({ type: 'boolean', ...(description ? { description } : {}) })
const ids = (description: string): ArgSchema => ({ type: 'array', items: s(), description })
const obj = (properties: Record<string, ArgSchema>, required: string[] = [], description?: string): ArgSchema => ({ type: 'object', properties, required, ...(description ? { description } : {}) })
const kindArg = (description?: string): ArgSchema => ({ type: 'string', enum: EDGE_KINDS, ...(description ? { description } : {}) })
const orNull = (description: string): ArgSchema => ({ type: ['string', 'null'], description })
const handle = s('a name for the new thing ($a, $b…) that later ops in the same batch can use instead of its id')

// A card type's link to another type (D-517).
const typeLink = obj({ to: s('the type it goes to: one of the six, or a ct-… id'), kind: kindArg('relates when left out'), must: { type: 'boolean', description: 'every card of this type needs one' }, there: s("what the other card's panel calls them; left out: this type's plural") }, ['to'])

const PLAN_SAID = 'its cards are rated by priority, impact and effort (card fields), for priorities decks; how sure each is comes from the tested cards linked to it and what those solve, as a feature’s'
// A plan of some of its fields (D-538 phase 4: a package rated by impact and effort).
const PLAN_SOME: ArgSchema = { type: 'array', items: { type: 'string', enum: PLAN_KEYS } }
const TESTED_SAID = 'its cards are tested: a status (card fields.validation) and evidence for and against, as a problem is'
const ROLE_SAID =
  'what its cards are like, so they link, count and compare as those do. who: a customer (others are for it, the FOR filter). pain: a problem (ideas solve it). rival: a competitor (competes-with, features matched to ours). bet: an idea (it solves problems, features rest on it). pain and bet are tested too. Only when its meaning is one of these'

const cardFields = obj(
  {
    validation: { type: 'string', enum: VALIDATIONS, description: 'customer, problem, idea: how far it is tested' },
    tags: { type: 'array', items: s() },
    notes: s(),
    regions: { type: 'array', items: s(), description: 'competitor only' },
    description: s('competitor only'),
    audience: s('competitor only'),
    pricing: s('competitor only'),
    url: s('competitor only'),
    priority: { type: 'string', enum: FEATURE_PRIORITIES, description: 'feature, or a type with a plan' },
    status: { type: 'string', enum: FEATURE_STATUSES, description: "feature only (a customer's, problem's or idea's is validation)" },
    impact: { type: 'string', enum: FEATURE_IMPACTS, description: 'feature, package, or a type with a plan' },
    effort: { type: 'string', enum: FEATURE_EFFORTS, description: 'feature, package, or a type with a plan' },
    criteria: { type: 'array', items: obj({ id: s('a–z 0–9, ≤ 16'), text: s() }, ['id', 'text']), description: 'a feature, or a type judged on (judged: true): what it is judged on (≤ 8)' },
    memberIds: ids('a package, or a card of a type that holds cards: the cards it holds'),
  },
  [],
  'fields to set; null takes one away',
)
// How text is set (update_text: null takes one away).
const nb = (description: string): ArgSchema => ({ type: ['boolean', 'null'], description })
const textStyle = (nullable: boolean): Record<string, ArgSchema> => {
  const e = (values: readonly (string | number)[], description: string): ArgSchema =>
    nullable ? { anyOf: [{ type: typeof values[0] === 'number' ? 'number' : 'string', enum: values }, { type: 'null' }], description } : { type: typeof values[0] === 'number' ? 'number' : 'string', enum: values, description }
  const t = (type: string, description: string): ArgSchema => ({ type: nullable ? [type, 'null'] : type, description })
  return {
    text: s('its words (a section: its name); not for the project title, which shows the workspace name'),
    kicker: t('string', 'heading: a small line over it; section: the number before its name (`02`)'),
    size: e(HEADING_SIZES, 'heading or section name: heading = H1, subheading = H2, minor = H3'),
    scale: e(TEXT_SCALES, 'paragraph or sticky note: text size'),
    color: e(LABEL_COLORS, 'its colour (a sticky note: its paper; not ink)'),
    bold: nullable ? nb('not for sticky notes') : b('not for sticky notes'),
    italic: nullable ? nb('not for sticky notes') : b('not for sticky notes'),
    caps: nullable ? nb('capitals; not for sticky notes') : b('capitals; not for sticky notes'),
    rotate: e([90, -90], 'heading or paragraph: turned a quarter (90 reads upwards)'),
    side: e(['left'], "section: its name up the left edge instead of the top"),
    folded: nullable ? nb('sticky note: held at its first height') : b('sticky note: held at its first height'),
    w: t('number', 'paragraph, sticky note, title: its width; section: its width (px)'),
    h: t('number', 'section: its height; sticky note: the least it is tall, its text can make it taller (px)'),
  }
}

const evidenceArgs = { kind: { type: 'string', enum: EVIDENCE_KINDS }, text: s('what was learned, a sentence or a quote'), stance: { type: 'string', enum: STANCES }, source: s('who or where'), url: s(), date: s('YYYY-MM-DD') }
// S7: a matrix's and a table's setup, typed (converted to the stored setup by src/ops/matrix.ts and table.ts).
const stepsArg: ArgSchema = {
  anyOf: [{ type: 'string', enum: SCALE_KEYS }, { type: 'array', items: { anyOf: [s('a label'), obj({ label: s(), glyph: s('≤ 4 characters'), tone: { type: 'string', enum: TONES } }, ['label'])] } }],
  description: `a scale (${SCALE_KEYS.join(', ')}) or 2–9 step labels, low to high`,
}
const axisSpec = (side: string) =>
  obj(
    {
      type: { anyOf: [{ type: 'string', enum: TYPES5 }, s('one of the workspace\'s own')], description: 'every card of this type joins by itself (new ones too)' },
      also: { type: 'array', items: s(), description: "the workspace's own types that join too (a Substitute beside competitor)" },
      plane: s('only the type\'s cards on this plane (id or name)'),
      cards: ids('cards added by hand (any type)'),
      names: { type: 'array', items: s(), description: 'typed names' },
      noun: s(`what one of the ${side} is called`),
      unfold: b('each card opens into its criteria (features) or its list\'s rows (a type with a list)'),
    },
    [],
    `the ${side}`,
  )
const matrixOptions = (nullable: boolean): Record<string, ArgSchema> => {
  const e = (values: readonly string[], description: string): ArgSchema => (nullable ? { anyOf: [{ type: 'string', enum: values }, { type: 'null' }], description } : { type: 'string', enum: values, description })
  const f = (description: string): ArgSchema => (nullable ? { type: ['boolean', 'null'], description } : b(description))
  return {
    cell: { type: 'string', enum: CELL_KINDS, description: 'what every cell holds: a step of a scale, a number or a short text' },
    scale: { type: 'string', enum: SCALE_KEYS, description: 'the steps, from a scale' },
    steps: stepsArg,
    unit: nullable ? orNull('number cells: €, h, %…') : s('number cells: €, h, %…'),
    not_relevant: f('allow "doesn\'t apply" (—): left out of the totals'),
    confidence: f('allow marking guesses (~ inferred, ? a guess)'),
    totals: f('show totals for each row and column'),
    totals_at: e(TOTALS_AT, 'where the totals are'),
    totals_as: e(TOTALS_AS, 'what the totals look like'),
    marks: f("a scale's cells as their glyphs instead of filled squares"),
  }
}
const ruleSpec = obj(
  { field: { anyOf: [{ type: 'string', enum: RULE_FIELDS }, s('a made type\'s choice: "Type: Field"')] }, not: b('is not'), values: { type: 'array', items: s(), description: "any of these: plane ids or names, card types, statuses, tags, the choice's values; title: the words it holds" } },
  ['field', 'values'],
)
const columnSpec = obj(
  {
    field: { anyOf: [{ type: 'string', enum: FIELDS }, s('a made type\'s field: "Type: Field"')], description: 'a card field, shown read-only (leave kind out)' },
    name: s('its head'),
    kind: { type: 'string', enum: OWN_KINDS, description: 'a column of its own: its values (name needed)' },
    unit: s('number columns'),
    steps: stepsArg,
    width: n('px, 48–640'),
  },
  [],
  '{ field } or { name, kind }',
)
const tableSpec = obj(
  {
    template: { type: 'string', enum: TABLE_TEMPLATES, description: 'cards: every card; blank: rows you name; with Test an idea installed also features, competitors' },
    rules: { type: 'array', items: ruleSpec, description: 'every rule must hold; none: every card' },
    manual: b('only the rows added by hand (a list of names)'),
    cards: ids('cards added by hand'),
    names: { type: 'array', items: s(), description: 'typed rows' },
    columns: { type: 'array', items: columnSpec, description: "replaces the template's columns (the name column is always first)" },
    sort: obj({ col: s('a column id or name; name for the rows'), desc: b() }, ['col']),
    page_size: n('rows a page'),
  },
  [],
  'table only: its setup, typed',
)
const matrixSpec = obj(
  { template: { type: 'string', enum: MATRIX_TEMPLATES, description: 'blank; with Test an idea installed also compare: features × competitors, pain: problems × customers, score: ideas × criteria' }, rows: axisSpec('rows'), cols: axisSpec('columns'), ...matrixOptions(false) },
  [],
  'matrix only: its setup, typed (left out: blank)',
)
const axisPatch = (side: string) =>
  obj(
    {
      type: { anyOf: [{ type: 'string', enum: TYPES5 }, s('an own type'), { type: 'null' }], description: 'null: only what was added by hand' },
      also: { anyOf: [{ type: 'array', items: s() }, { type: 'null' }], description: 'own types that join too; null: none' },
      plane: orNull('narrow the type to one plane (id or name); null: every plane'),
      noun: orNull(`what one of the ${side} is called`),
      unfold: b('cards open into their criteria or their list\'s rows'),
      open: ids('unfolding cards shown open'),
      fold: ids('those shown folded'),
      bring_back: b('the cards taken out come back'),
    },
    [],
    `the ${side}`,
  )
const axisArg = { type: 'string', enum: ['rows', 'cols'] } as ArgSchema
// S8: tasks and decks.
const day = (what: string, nullable: boolean): ArgSchema => ({ type: nullable ? ['string', 'null'] : 'string', description: `${what}, YYYY-MM-DD${nullable ? '; null takes it away' : ''}` })
const taskFields = (nullable: boolean): Record<string, ArgSchema> => {
  const t = (type: string, description: string): ArgSchema => ({ type: nullable ? [type, 'null'] : type, description })
  return {
    notes: t('string', 'longer notes'),
    assignee: t('string', "a member's uid: who it's given to"),
    assigneeName: t('string', "their name, shown on the task (left out: as other tasks show them)"),
    start: day('its first day (a first day past the due day it keeps moves that along, and the other way)', nullable),
    due: day('its due day', nullable),
    card: t('string', 'the card it is for (its id)'),
    priority: nullable ? { anyOf: [{ type: 'string', enum: PRIORITIES }, { type: 'null' }] } : { type: 'string', enum: PRIORITIES },
    labels: { type: nullable ? ['array', 'null'] : 'array', items: s(), description: '#labels, ≤ 20' },
    checks: { type: nullable ? ['array', 'null'] : 'array', items: { anyOf: [s('a step'), obj({ id: s('keep a step\'s id when rewriting the list'), text: s(), done: b() }, ['text'])] }, description: 'its checklist (the whole list), ≤ 50 steps' },
  }
}
const deckSpec = obj(
  {
    template: { type: 'string', enum: DECK_TEMPLATES, description: 'tasks: todo · doing · done; features (with Test an idea installed): features by status; priorities: features, packages and types with a plan, effort × impact, corners named' },
    holds: { type: 'string', enum: ['tasks', 'cards'], description: 'tasks (default) or cards from the planes' },
    columns: { type: 'array', items: { anyOf: [s('its name'), obj({ name: s(), limit: n('most tasks it should hold'), done: b('the finished column') }, ['name'])] }, description: 'tasks: its columns, left to right (left out: todo · doing · done)' },
    finished: s('tasks: the finished column, by name'),
    lanes: { type: 'string', enum: LANES, description: 'tasks: lanes across the columns by who a task is given to, or by card' },
    rules: { type: 'array', items: ruleSpec, description: 'cards: which cards (every rule must hold)' },
    cards: ids('cards: cards added by hand'),
    col_field: { anyOf: [{ type: 'string', enum: CARD_FIELDS }, s('a made type\'s choice: "Type: Field"')], description: "cards: the field its columns are the values of (status when left out)" },
    row_field: { anyOf: [{ type: 'string', enum: CARD_FIELDS }, s('a made type\'s choice: "Type: Field"')], description: 'cards: another field of the same cards, across the columns as rows' },
    names: { type: 'array', items: obj({ col: s("the column field's value"), row: s("the row field's value (`-` for no value)"), name: s(), tone: { type: 'string', enum: BOX_TONES } }, ['col', 'row']), description: 'cards: names for its boxes' },
  },
  [],
  'deck only: its setup, typed (left out: todo · doing · done)',
)
const featureFields = { name: s(), description: s(), category: s(), availability: { type: 'string', enum: AVAILABILITIES }, url: s() }

// What a type's cards count (D-536, counts.ts), as create_card_type and update_card_type take it.
const COUNTS_ARG = {
  type: 'array',
  items: obj(
    {
      what: { type: 'string', enum: ['count', 'sum', 'done'], description: 'how many, the sum of a number or money field, or how many are done of all (by their stage)' },
      over: { type: 'string', enum: ['linked', 'members', 'parts', 'rows'], description: 'the cards linked to it, those it holds, its parts, or its list’s rows' },
      kind: s('linked only: the link’s kind (solves, part-of, competes-with, for, relates…); none: any'),
      of: s('the type counted, by id; none: any'),
      field: s('a sum: the number or money field added up, by key (of `of`, or of its list)'),
      open: { type: 'boolean', description: 'only those not done or stopped yet' },
      words: s('what is said after the number (`requests`, `worth`); none: made from the rest'),
    },
    ['what', 'over'],
  ),
}

export const OPS: OpDef[] = [
  {
    name: 'create_card',
    kind: 'card',
    summary: 'Make a card on a plane, whole: title, fields, links, parts and evidence in one step.',
    args: obj(
      {
        type: s(`${CARD_TYPES.join(', ')}, or a workspace type's id (ct-…, from create_card_type or the map)`),
        plane: s('the plane it goes on'),
        title: s('left out with from_text: the text\'s own words'),
        from_text: s('the text (a sticky note, a paragraph) this card is made from: its title keeps those words'),
        fields: cardFields,
        where: obj({ near: s('right of this card, or under this heading or paragraph, on the plane') }, [], 'left out: the first clear spot on the plane'),
        links: { type: 'array', items: obj({ to: s('a card'), kind: kindArg('as drawn when left out'), label: s(), reverse: b('the link points at the new card') }, ['to']) },
        parts: { type: 'array', description: 'parts: new cards of its type, each part of it', items: { anyOf: [s('its title'), obj({ title: s(), fields: cardFields }, ['title'])] } },
        evidence: { type: 'array', items: obj(evidenceArgs, ['kind', 'text', 'stance']) },
        values: { type: 'object', description: "a workspace type's own fields, by label: { \"Revenue\": 4000, \"Channels\": [\"email\", \"events\"], \"Site\": \"acme.com\" } (choices a list, link an address); only what the workspace or the person says, the rest left out and named in your answer" },
        handle,
      },
      ['type', 'plane'],
    ),
    build: createCard,
  },
  {
    name: 'create_card_type',
    kind: 'card',
    summary: "A card type of the workspace's own, only when no type's meaning in the map fits, whatever it is called (a Vendor is a Supplier: use it and say so). Small: the few fields people compare or decide by, the rest in notes. why: what no type here holds. Its id: ct-<name>, -2 when taken: use its $handle; its cards: create_card with values.",
    args: obj(
      {
        name: s('what one card is called, a word or two: Partner'),
        plural: s('left out: the name + s'),
        meaning: s('one or two sentences: what one is and when to make one'),
        tone: { type: 'string', enum: [...OWN_TONES], description: 'its colour; types that belong together may share one' },
        icon: { type: 'string', enum: [...TYPE_ICONS], description: 'its sign on its small card in the + menu; left out: a star' },
        fields: { type: 'array', description: 'a few fields at most, each with a label and kind', items: obj({ label: s(), kind: { type: 'string', enum: [...OWN_FIELD_KINDS] }, options: { type: 'array', items: s(), description: 'a choice: its values, needed; choices (several values on one card): the values to tick, or left out for words typed freely, as regions' }, group: s('the head it stands under in its panel, a few words (Contact, Money); fields of one group together; left out, under details'), show: { type: 'string', enum: [...FIELD_PLACES], description: 'head: by the badge (one field; not with a plan or a status); face: a row on the card (at most 2); foot: a small fact at its foot (at most 3 with a plan\'s); panel: only in its panel; left out: the first two on the face' }, look: { type: 'string', enum: [...FACE_LOOKS], description: 'how it looks there: row (label and value), word (value alone), chip (in a box; several values each), lamp (a dot; a stage lit by where it means), text (two lines), bar (a choice as cells to its place); by the badge word, lamp or chip; at the foot row or word; left out, the first' } }, ['label']) },
        links: { type: 'array', description: 'the types its cards link to', items: typeLink },
        holds: { type: 'boolean', description: "its cards hold other cards, as a package does (their ids in a card's fields.memberIds)" },
        judged: { type: 'boolean', description: "its cards list what they are judged on, as a feature's must-haves (a card's fields.criteria); a matrix unfolds them into rows" },
        wide: { type: 'boolean', description: 'its cards are half as wide again on a plane (12 grid steps, not 8): for longer values on the face' },
        parts: { type: 'boolean', description: 'its cards have parts of their own type, by part-of links, folded inside as a tree (a sub-deal, a smaller step)' },
        stage: {
          ...obj({ field: s('one of its choice fields, by its label'), means: { type: 'object', description: 'what each value means, by value: todo, going, done, stopped; a value left out means what its place does (first todo, last done, the rest going)' } }, ['field']),
          description: 'where its cards are: one choice field, shown by the badge with how long each card has stood there',
        },
        counts: { ...COUNTS_ARG, description: 'what its cards’ faces count, worked out when read, never stored or set: at most three' },
        plan: { anyOf: [{ type: 'boolean' }, PLAN_SOME], description: `${PLAN_SAID}; or only some of them` },
        tested: { type: 'boolean', description: TESTED_SAID },
        role: { type: 'string', enum: [...OWN_ROLES], description: ROLE_SAID },
        list: obj({ one: s('what a row is called: product'), many: s('left out: one + s'), fields: { type: 'array', description: 'at most 6 besides its name', items: obj({ label: s(), kind: { type: 'string', enum: [...OWN_FIELD_KINDS] }, options: { type: 'array', items: s() } }, ['label']) }, groupBy: s('the label of a choice field its rows are grouped by'), compares: s('a type its rows are compared with, by id or name: each row ≈ one card of it (as a competitor’s features ≈ ours)') }, ['one']),
        handle,
      },
      ['name', 'meaning'],
    ),
    build: createCardType,
  },
  {
    name: 'update_card_type',
    kind: 'card',
    summary: "Change a workspace's own card type: its name, colour, meaning, or its fields by steps naming each by its key (add, rename, drop, turn, place, choices, order; the keys are in the map), or how it links to other types; its cards follow.",
    args: obj(
      {
        type: s('its id (ct-…)'),
        name: s(),
        plural: s(),
        meaning: s(),
        tone: { type: 'string', enum: [...OWN_TONES] },
        icon: { type: 'string', enum: [...TYPE_ICONS] },
        add: { type: 'array', description: 'new fields, after the others', items: obj({ label: s(), kind: { type: 'string', enum: [...OWN_FIELD_KINDS] }, options: { type: 'array', items: s(), description: 'a choice: its values, each once; choices (several values): the values to tick, or left out for words typed freely' }, group: s('the head it stands under in its panel, a few words (Contact, Money); fields of one group together; left out, under details'), show: { type: 'string', enum: [...FIELD_PLACES], description: 'head: by the badge (one); face: a row on the card (at most 2); foot: a small fact (at most 3 with a plan\'s); panel: only in its panel; left out: the face while it has room' }, look: { type: 'string', enum: [...FACE_LOOKS], description: 'how it looks there: row (label and value), word (value alone), chip (in a box; several values each), lamp (a dot; a stage lit by where it means), text (two lines), bar (a choice as cells to its place); by the badge word, lamp or chip; at the foot row or word; left out, the first' } }, ['label']) },
        rename: { type: 'array', description: "a field's label, by its key", items: obj({ key: s(), label: s() }, ['key', 'label']) },
        drop: { type: 'array', items: s(), description: 'keys of fields to delete: what every card holds in them goes too (a delete: give a why)' },
        turn: { type: 'array', description: "a field's kind, by its key: only text ↔ long; number, choice, date or link → text or long; number ↔ money; choices never turns", items: obj({ key: s(), kind: { type: 'string', enum: [...OWN_FIELD_KINDS] } }, ['key', 'kind']) },
        place: { type: 'array', description: 'where a field shows and how it looks there, by its key: head (by the badge, one), face (a row, at most 2), foot (at most 3 with a plan\'s), panel; a look left out is kept where it still fits; null, the place\'s first', items: obj({ key: s(), show: { type: 'string', enum: [...FIELD_PLACES] }, look: orNull(`one of ${FACE_LOOKS.join(', ')}, as fits its kind there; null, the place's first`) }, ['key']) },
        group: { type: 'array', description: "the head a field stands under in its card's panel, by its key; null takes it out of its group (under details)", items: obj({ key: s(), group: { anyOf: [s(), { type: 'null' }] } }, ['key', 'group']) },
        choices: { type: 'array', description: "a choice's values added, taken away, or written anew (rename: in place, its cards follow), by its key; what cards hold of one taken away goes too (a delete: give a why)", items: obj({ key: s(), add: { type: 'array', items: s() }, drop: { type: 'array', items: s() }, rename: { type: 'array', items: obj({ from: s(), to: s() }, ['from', 'to']) } }, ['key']) },
        order: { type: 'array', items: s(), description: 'field keys in the order they show; those left out keep theirs after' },
        holds: { type: 'boolean', description: 'its cards hold other cards; false: each lets go of what it held (the cards stay)' },
        judged: { type: 'boolean', description: "its cards list what they are judged on; false: every card's must-haves go, with their scores in matrices (a delete: give a why)" },
        wide: { type: 'boolean', description: 'its cards half as wide again on a plane (12 grid steps, not 8), or back to 8' },
        parts: { type: 'boolean', description: 'its cards have parts of their own type; false: their part-of links stay, no longer folded inside' },
        plan: { anyOf: [{ type: 'boolean' }, PLAN_SOME], description: `${PLAN_SAID}; or only some of them; false, or one left out: what its cards hold of it goes (a delete: give a why)` },
        tested: { type: 'boolean', description: `${TESTED_SAID}; false: their statuses and evidence go (a delete: give a why)` },
        role: { anyOf: [{ type: 'string', enum: [...OWN_ROLES] }, { type: 'null' }], description: ROLE_SAID },
        list: { ...obj({ one: s(), many: s(), groupBy: s('a choice field of the list, by key; null: none'), compares: s('a type its rows are compared with, each ≈ one card of it (as a competitor’s features ≈ ours); null: none, every row unmatched') }), description: 'its list inside: switched on with one (what a row is called), renamed, grouped; null switches it off and deletes every row (a delete: give a why)' },
        links: {
          ...obj({
            set: { type: 'array', items: typeLink },
            drop: { type: 'array', items: s(), description: 'the types it no longer links to' },
          }),
          description: 'how its cards link to other types: new or changed, and taken away. Links already drawn stay',
        },
        listFields: { type: 'object', description: "its list's fields by the same steps as the type's (add, rename, drop, turn, choices, order), by key" },
        stage: {
          anyOf: [obj({ key: s('a choice field, by key'), means: { type: 'object', description: 'what each value means, by value: todo (not started), going (under way), done, stopped (lost, dropped); a value left out means what its place does (first todo, last done, the rest going)' } }, ['key']), { type: 'null' }],
          description: 'where its cards are: one choice field, shown by the badge with how long each card has stood there, its values read alike in every bundle; null: none',
        },
        counts: {
          anyOf: [COUNTS_ARG, { type: 'null' }],
          description: 'what its cards’ faces count, worked out when read, never stored or set: the whole list, at most three; null: none',
        },
      },
      ['type'],
    ),
    build: updateCardType,
  },
  {
    name: 'delete_card_type',
    kind: 'card',
    summary: "Delete a workspace's own card type no card is of (one with cards is refused: delete or retype them first).",
    args: obj({ type: s('its id (ct-…)') }, ['type']),
    build: deleteCardType,
  },
  {
    name: 'change_card_type',
    kind: 'card',
    summary: "Give a card another type, the same card kept (its links, places, tasks): fields carried over by label, the rest written into its notes; evidence follows to a tested type. Not a package, a card in one, one with parts, a competitor with features or a matched feature.",
    args: obj({ card: s(), to: s("the new type: one of the six, or a workspace type's id (ct-…)") }, ['card', 'to']),
    build: changeCardType,
  },
  {
    name: 'create_block_canvas',
    kind: 'piece',
    summary: 'A new plane laid out as a canvas of named blocks (sections of cards), in bands of columns; the app places them.',
    args: obj(
      {
        name: s('the plane\'s name'),
        canvas: s('the canvas it goes on (main for the first)'),
        bands: {
          type: 'array',
          description: 'top to bottom; a band of 3+ columns has one-card-wide columns, a band of fewer fills the width',
          items: obj(
            {
              columns: {
                type: 'array',
                description: 'left to right; each column a list of blocks, top to bottom',
                items: {
                  type: 'array',
                  items: obj(
                    {
                      name: s('the block\'s name, as the canvas names it'),
                      type: s('the card type of its cards: one of the six, or a ct-… id'),
                      cards: { type: 'array', items: obj({ title: s('a few words'), notes: s('the full statement and its source link'), tags: { type: 'array', items: s() }, values: { type: 'object', description: "the type's own fields, by label" } }, ['title']) },
                    },
                    ['name', 'type'],
                  ),
                },
              },
            },
            ['columns'],
          ),
        },
        handle,
      },
      ['name', 'canvas', 'bands'],
    ),
    build: createBlockCanvas,
  },
  {
    name: 'update_card',
    kind: 'card',
    summary: "Change a card: its title, fields, or its spot and fold on a plane it's on.",
    args: obj({ card: s(), plane: s("the plane for x, y and folded (its home when left out)"), title: s(), fields: cardFields, values: { type: 'object', description: "a workspace type's own fields, by label" }, x: n(), y: n(), folded: b(), w: n("a card that holds cards: its frame's width while open"), h: n("its frame's height") }, ['card']),
    build: updateCard,
  },
  {
    name: 'create_package',
    kind: 'package',
    summary: 'Group cards on their plane in a card that holds cards: a package, or a type of the workspace with holds on (named "Package N", "Release N"… unless named).',
    args: obj({ cards: ids('the cards it holds'), plane: s(), name: s(), type: s('package (the default) or a workspace type that holds cards (ct-…)'), handle }, ['cards']),
    build: createPackage,
  },
  {
    name: 'delete',
    kind: 'any',
    summary:
      "Delete cards (with their links, places, evidence, competitor features and matches), links, evidence, competitor features, matches, text (a section alone: what it holds stays), pieces (a plane with its cards, text and links, though a card also on another plane stays there; a matrix or table with its cells; a deck with its tasks), canvases (with everything on them; never the first), tasks, or a deck's column (its tasks move to the end of the column before it; never the last). On a plane, cards also elsewhere only come off it. A piece on several canvases needs scope.",
    args: obj(
      {
        ids: ids('what to delete'),
        plane: s('delete here only: cards on other planes stay there'),
        everywhere: b('delete cards from every plane, pieces from every canvas'),
        scope: { type: 'string', enum: ['here', 'everywhere'], description: 'a piece on several canvases: here takes it off canvas only, everywhere deletes it' },
        canvas: s('with scope here: the canvas it comes off'),
        deck: s("a deck column's id that several decks share: the deck it is on"),
      },
      ['ids'],
    ),
    build: deleteAny,
  },
  {
    name: 'duplicate',
    kind: 'card',
    summary: 'Copy cards and text onto a plane, with the links between them (not evidence, competitor features, tasks or places).',
    args: obj({ ids: ids('cards and text'), from: s('the plane they are shown on'), to: s('the plane the copies go on'), by: { type: 'array', items: n(), description: '[dx, dy], plane px' }, handle }, ['ids', 'to']),
    build: duplicate,
  },
  {
    name: 'link',
    kind: 'link',
    summary: 'Link two cards (kind as drawn when left out: for, solves, competes-with, inspired-by, relates, part-of, depends-on, contradicts).',
    args: obj({ from: s(), to: s(), kind: kindArg('as drawn when left out'), label: s(), handle }, ['from', 'to']),
    build: link,
  },
  { name: 'unlink', kind: 'link', summary: 'Remove a link.', args: obj({ link: s() }, ['link']), build: unlink },
  {
    name: 'update_link',
    kind: 'link',
    summary: "Change a link's kind or label, or turn it round.",
    args: obj({ link: s(), kind: kindArg(), label: orNull('empty or null takes it away'), reverse: b() }, ['link']),
    build: updateLink,
  },
  {
    name: 'create_evidence',
    kind: 'evidence',
    summary: 'Add what was learned to a customer, problem or idea, or a card of a tested type. from_task: what a finished task taught (on its card unless card is said); the task is marked as logged.',
    args: obj({ card: s('needed unless from_task is for a card'), ...evidenceArgs, from_task: s('the task it was learned from'), handle }, ['kind', 'text', 'stance']),
    build: createEvidence,
  },
  {
    name: 'update_evidence',
    kind: 'evidence',
    summary: 'Change a piece of evidence.',
    args: obj({ evidence: s(), fields: obj(evidenceArgs) }, ['evidence', 'fields']),
    build: updateEvidence,
  },
  {
    name: 'create_competitor_feature',
    kind: 'feature',
    summary: "Add a feature to a competitor, or to a card of a type like one, optionally matched to one of ours.",
    args: obj({ competitor: s(), ...featureFields, ours: orNull('our feature it matches'), handle }, ['competitor', 'name']),
    build: createCompetitorFeature,
  },
  {
    name: 'update_competitor_feature',
    kind: 'feature',
    summary: "Change a competitor's feature, or which of ours it matches (ours: null for none).",
    args: obj({ feature: s(), fields: obj(featureFields), ours: orNull('our feature it matches; null: none') }, ['feature']),
    build: updateCompetitorFeature,
  },
  {
    name: 'create_list_row',
    kind: 'card',
    summary: "Add a row to the list inside a card of a workspace's own type (one whose type has a list): its name and its list's fields by label.",
    args: obj({ card: s(), name: s(), values: { type: 'object', description: "the list's fields by label or key" }, ours: s('the card it matches (≈), when its list is compared with a type: a card of that type'), handle }, ['card', 'name']),
    build: createListRow,
  },
  {
    name: 'update_list_row',
    kind: 'card',
    summary: "Change a row of a card's list: its name, or its fields by label or key ('' clears one). A row is deleted with delete.",
    args: obj({ row: s(), name: s(), values: { type: 'object', description: "the list's fields by label or key" }, ours: orNull('the card it matches (≈), of the type its list is compared with; null: none') }, ['row']),
    build: updateListRow,
  },
  {
    name: 'create_text',
    kind: 'text',
    summary: 'Write text on a plane or the canvas: a heading (H1–H3), paragraph, sticky note, section (round things) or the project title (canvas only, one per workspace).',
    args: obj(
      {
        kind: { type: 'string', enum: TEXT_KINDS },
        plane: s('the plane it goes on; left out: the canvas'),
        canvas: s('on the canvas: which one (left out: the one shown)'),
        ...textStyle(false),
        where: {
          anyOf: [obj({ near: s('right of this text, card (on its plane) or piece (on the canvas), two grid steps (50 px) clear, its top level with it, moved down past what is there') }, ['near']), obj({ in_section: s('inside this section, under what it holds') }, ['in_section'])],
          description: 'left out: a clear spot (a plane: the first from its top-left; the canvas: under everything)',
        },
        around: ids('section only: the text, cards or pieces it goes round (its box fitted to them)'),
        handle,
      },
      ['kind'],
    ),
    build: createText,
  },
  {
    name: 'update_text',
    kind: 'text',
    summary: 'Change text: its words or how it is set (size, scale, colour, bold, italic, caps, turn, side, fold). To move it: arrange.',
    // w, h, x, y stay out of the model's schema (the builder takes them, for the UI's resize and drag): moving is
    // arrange, sizing a resize op (S6).
    args: obj({ id: s('the text'), ...Object.fromEntries(Object.entries(textStyle(true)).filter(([k]) => k !== 'w' && k !== 'h')) }, ['id']),
    build: updateText,
  },
  {
    name: 'arrange',
    kind: 'any',
    summary:
      "Lay out text, cards and pieces of one space (a plane, or a canvas) by meaning: never coordinates. layout: grid, row, column (in a section rows and columns wrap), cluster (groups by type, tag, status or given groups, optionally with headings, named by handle: <handle>_heading1…), flow (cards by their links: each connected group, or each topic of a big one, a band read left to right along the chain customer → problem → competitor → idea → feature, linked cards level with each other; cards with no link below), align-left/centre/right/top/middle/bottom, spread-x/y. where: beside a thing (near, side), inside a section (it grows to hold them; refused when that would cover things outside it), or left out (the same as at: clear): where they are, pushed to the nearest clear spot. Things already there stay near their spot unless the person asks to move them. The app keeps them on the grid, apart, and clear of everything else; other sections are never entered. A member of an unfolded package moves only with its package. A section carries what's wholly inside it, a folded card its parts, a package its members, a plane or deck what's stuck to it. Or move by [dx, dy] (by). A card's spot on a plane other than its home needs that plane.",
    args: obj(
      {
        items: ids('what moves (one space: a plane\'s cards and text, or a canvas\'s pieces and text)'),
        layout: { type: 'string', enum: LAYOUTS, description: 'how they go together; left out with where: grid' },
        where: {
          anyOf: [
            obj({ near: s('a thing that stays, in the same space'), side: { type: 'string', enum: SIDES, description: 'left out: the first side with room (right, below, left, above)' } }, ['near']),
            obj({ in_section: s('a section in the same space: the block goes inside, under what it holds; the section grows to fit') }, ['in_section']),
            obj({ at: { type: 'string', enum: ['clear'], description: 'the nearest clear area to where they are now (the same as leaving where out)' } }, ['at']),
          ],
          description: 'where the block goes; left out: where they are now, pushed to the nearest clear spot if it would land on something',
        },
        group_by: {
          anyOf: [{ type: 'string', enum: GROUP_KEYS }, { type: 'array', items: obj({ name: s(), items: ids('its things') }, ['name', 'items']) }],
          description: 'cluster only: by card type (default), first tag, status, or the groups given',
        },
        headings: b('cluster only: an H3 over each group, made in the same step'),
        handle: s('cluster headings: their handles are <handle>_heading1… (in a batch without one: $<step>_heading1…; called alone: $heading1…)'),
        by: { type: 'array', items: n(), description: '[dx, dy] in their space px (instead of layout)' },
        plane: s("the plane the cards are shown on: needed for a card's place on a plane that isn't its home (left out: each card's home)"),
        canvas: s('the canvas the pieces are on (left out: the one shown)'),
        carry: b("false: a section moves without what's inside it, a plane without what's stuck to it"),
        stick: b("with by: a matrix, table, deck or timeline ending within 48 px of a plane's edge (a timeline: a deck's too) snaps there and sticks to it"),
      },
      ['items'],
    ),
    build: arrangeAny,
  },
  {
    name: 'place_on',
    kind: 'place',
    summary: 'Show the same cards on another plane too (cards + plane; with their parts and members; move: their home moves there), or the same pieces on another canvas too (pieces + canvas; with what is stuck to them).',
    args: obj({ cards: ids('the cards'), plane: s(), move: b(), pieces: ids('the pieces'), canvas: s('the canvas they go on too'), from: s('the canvas the pieces are shown on (left out: the one shown)') }),
    build: (ctx: OpCtx, args: { pieces?: string[]; canvas?: string; from?: string; cards?: string[] }) => (args.pieces || args.canvas ? piecesOnPlan(ctx, args as Parameters<typeof piecesOnPlan>[1]).plan : placeOn(ctx, args as Parameters<typeof placeOn>[1])),
  },
  {
    name: 'take_off',
    kind: 'place',
    summary: "Take cards off one plane (cards + plane), or pieces off one canvas (pieces + canvas); they stay on the others (a card on no other plane isn't touched; a piece on no other canvas is refused: delete it).",
    args: obj({ cards: ids('the cards'), plane: s(), pieces: ids('the pieces'), canvas: s() }),
    build: (ctx: OpCtx, args: { pieces?: string[]; canvas?: string }) => (args.pieces || args.canvas ? piecesOff(ctx, args as Parameters<typeof piecesOff>[1]) : takeOff(ctx, args as Parameters<typeof takeOff>[1])),
  },
  {
    name: 'create_piece',
    kind: 'piece',
    summary: 'Put a piece on a canvas: a plane (cards go on it), a deck (tasks), a matrix, a table, a timeline, a documents list, or media: one document, picture or link out of the documents. Optionally stuck to a plane (a timeline: a deck or a plane).',
    args: obj(
      {
        kind: { type: 'string', enum: PIECE_KINDS.filter((k) => k !== 'document') },
        name: s(),
        canvas: s('the canvas it goes on (main for the first)'),
        matrix: matrixSpec,
        table: tableSpec,
        deck: deckSpec,
        setup: { type: 'object', description: "timeline or documents list: its setup as the piece stores it; left out, a blank one (a matrix, table or deck: use matrix / table / deck)" },
        doc: s('media only: the shared document, picture or link it shows'),
        stuck_to: s('matrix, table, deck: the plane it sticks to; timeline: a deck or a plane'),
        where: obj({ near: s('right of this piece') }, ['near'], 'left out: beside what it sticks to, else under everything on the canvas'),
        handle,
      },
      ['kind', 'canvas'],
    ),
    build: createPiece,
  },
  {
    name: 'update_piece',
    kind: 'piece',
    summary: "Change a piece: its name, framed (false lays a matrix, table, deck, timeline or documents out of its window onto the canvas), what it's stuck to (null lets go), a documents list's view.",
    args: obj(
      {
        id: s('the piece'),
        name: orNull('null or empty takes it away (it shows its kind)'),
        framed: b(),
        stuck_to: orNull('a plane (a timeline: a deck or a plane); null lets go'),
        documents: obj({ view: { type: 'string', enum: DOC_VIEWS }, pageSize: n(), kinds: { type: 'array', items: s() }, sort: obj({ col: s(), desc: b() }) }, [], 'documents list only'),
      },
      ['id'],
    ),
    build: updatePiece,
  },
  {
    name: 'rename',
    kind: 'any',
    summary: "Rename a piece, a canvas or a deck's column (a card's title: update_card; text: update_text; a task: update_task).",
    args: obj({ id: s(), name: s(), deck: s("a column's deck, when its id is on several") }, ['id', 'name']),
    build: (ctx: OpCtx, args: { id: string; name: string; deck?: string }) => {
      const onPiece = ctx.ws.pieces.some((p) => p.id === args.id) || ctx.ws.canvases.some((c) => c.id === args.id)
      const col = !onPiece && typeof args.id === 'string' ? columnById(ctx, 'rename', args.id, args.deck) : null
      return col ? { ...updateDeckColumn(ctx, { deck: col.deck.id, column: col.col.id, name: args.name }), op: 'rename' } : rename(ctx, args)
    },
  },
  {
    name: 'resize',
    kind: 'any',
    summary: "Resize a piece (at least 325 × 200; framed only; what's stuck to it follows) or text: a paragraph's or the title's width, a section's or sticky note's width and height (a note's height is the least it is: its text can make it taller).",
    args: obj({ id: s(), w: n('px'), h: n('px; a piece, a section or a sticky note only') }, ['id', 'w']),
    build: resize,
  },
  { name: 'create_canvas', kind: 'canvas', summary: 'Make a canvas (after the others).', args: obj({ name: s(), handle }, ['name']), build: createCanvas },
  { name: 'move_canvas', kind: 'canvas', summary: 'Move a canvas one place up or down in the list.', args: obj({ canvas: s(), by: { type: 'string', enum: ['up', 'down'] } }, ['canvas', 'by']), build: moveCanvas },
  {
    name: 'move_to_canvas',
    kind: 'canvas',
    summary: "Move pieces and the canvas's text to another canvas, with what's stuck to them and what their sections hold; they land where they were or the nearest clear place.",
    args: obj({ items: ids('pieces and text on the canvas'), canvas: s('where they go'), from: s('the canvas they are on (left out: the one shown)') }, ['items', 'canvas']),
    build: moveToCanvas,
  },
  {
    name: 'update_matrix',
    kind: 'matrix',
    summary: "Change a matrix's setup: start over from a template, the cells' kind, steps, unit, options, totals, or an axis (its type, plane, name, unfolding, cards shown open, taken-out cards brought back).",
    args: obj({ id: s('the matrix'), template: { type: 'string', enum: MATRIX_TEMPLATES }, name: s(), rows: axisPatch('rows'), cols: axisPatch('columns'), ...matrixOptions(true) }, ['id']),
    build: updateMatrix,
  },
  {
    name: 'update_table',
    kind: 'table',
    summary: "Change a table's setup: start over from a template, its rules (a plane rule set by sticking stays), only-by-hand, sort, rows a page, taken-out cards brought back.",
    args: obj(
      {
        id: s('the table'),
        template: { type: 'string', enum: TABLE_TEMPLATES },
        name: s(),
        rules: { type: 'array', items: ruleSpec, description: 'replaces the rules' },
        manual: b(),
        sort: { anyOf: [obj({ col: s('a column id or name; name for the rows'), desc: b() }, ['col']), { type: 'null' }], description: 'null: the rules\' order' },
        page_size: { type: ['number', 'null'], description: 'rows a page; null: all on one' },
        bring_back: b(),
      },
      ['id'],
    ),
    build: updateTable,
  },
  {
    name: 'axis_add',
    kind: 'lens',
    summary: "Add a row or column to a matrix (a card, or a typed name; a card of the axis's type taken out comes back), a row to a table (a card or a name), or a column to a table ({ field } read-only, or { name, kind } its own).",
    args: obj({ id: s('the matrix or table'), axis: axisArg, card: s(), name: s(), column: columnSpec, handle }, ['id', 'axis']),
    build: axisAdd,
  },
  {
    name: 'axis_remove',
    kind: 'lens',
    summary: "Take a row or column out of a matrix or table: a card its type or rules bring is hidden (its cells kept for when it comes back), one added by hand goes with its cells; a table's column goes with its cells. A criterion row: update_card.",
    args: obj({ id: s('the matrix or table'), axis: axisArg, entry: s('its key, a card id or title, a typed name or a column id or name') }, ['id', 'axis', 'entry']),
    build: axisRemove,
  },
  {
    name: 'axis_update',
    kind: 'lens',
    summary: "Rename a typed row or column (a card's row reads its title: update_card), or change a table's column: name, kind, unit, steps, width (the name column: width only), move left or right.",
    args: obj(
      {
        id: s('the matrix or table'),
        axis: axisArg,
        entry: s('its key or name; a column id or name, `name` for the name column'),
        name: s(),
        kind: { type: 'string', enum: OWN_KINDS },
        unit: orNull('number columns'),
        steps: { ...stepsArg, description: `scale columns only: a scale (${SCALE_KEYS.join(', ')}) or 2–9 step labels, low to high` },
        width: { type: ['number', 'null'], description: 'px 48–640; null: its own' },
        move: { type: 'string', enum: ['left', 'right'] },
      },
      ['id', 'axis', 'entry'],
    ),
    build: axisUpdate,
  },
  {
    name: 'update_cell',
    kind: 'lens',
    summary: "Fill a matrix's or table's cell, rows and columns by name (a card's title, a typed name, `Feature › criterion`, a column's name) or key: its value (a step's label or 1…, a number, a text; a check true/false), a note, doesn't-apply, how sure; null clears one, clear: true empties the cell.",
    args: obj(
      {
        id: s('the matrix or table'),
        row: s('the row: key or name'),
        col: s('the column: key or name'),
        value: { type: ['string', 'number', 'boolean', 'null'], description: 'as the cells say; null clears it' },
        note: orNull('null takes it away'),
        not_relevant: { type: ['boolean', 'null'], description: 'matrix: "doesn\'t apply" (—), if allowed' },
        confidence: { anyOf: [{ type: 'string', enum: CONFIDENCES }, { type: 'null' }], description: 'matrix: how sure, if guesses are allowed' },
        clear: b('everything in the cell taken away'),
      },
      ['id', 'row', 'col'],
    ),
    build: updateCell,
  },
  {
    name: 'create_task',
    kind: 'task',
    summary: "Add a task to a deck (one that holds tasks): in a column (the first when left out), before or after another task (else at the end), with who it's given to, days, a card, a priority, labels, a checklist and notes.",
    args: obj(
      {
        deck: s('the deck, by id or name'),
        title: s(),
        column: s('by id or name; left out, the first'),
        ...taskFields(false),
        before: s('a task in that column it goes before'),
        after: s('a task in that column it goes after'),
        handle,
      },
      ['deck', 'title'],
    ),
    build: createTask,
  },
  {
    name: 'update_task',
    kind: 'task',
    summary: "Change a task, or several the same way: its title, notes, who it's given to, first and due days, card, priority, labels, checklist, or learned: 'skip' (nothing to log). null takes a field away. To log what it taught: create_evidence from_task.",
    args: obj({ task: s(), tasks: ids('several, changed the same way'), title: s(), ...taskFields(true), learned: { anyOf: [{ type: 'string', enum: ['skip'] }, { type: 'null' }], description: "'skip': not logging what it taught" } }),
    build: updateTask,
  },
  {
    name: 'move_task',
    kind: 'task',
    summary: "Move tasks (one step for all, in the order given) to a column, before or after a task there (else at the end); deck: onto another deck that holds tasks; lane: into a lane (a member's uid or a card's id by the deck's lanes, none for nobody).",
    args: obj(
      {
        task: s(),
        tasks: ids('several, in the order they go'),
        column: s('by id or name'),
        deck: s('another deck (id or name); left out, their own'),
        lane: s("the deck's lanes: a member's uid (by who) or a card id (by card); none: nobody / no card"),
        before: s('a task they go before'),
        after: s('a task they go after'),
      },
      [],
    ),
    build: moveTask,
  },
  {
    name: 'update_deck',
    kind: 'deck',
    summary:
      "Change a deck's setup: what it holds (tasks or cards; switching to cards with tasks on it needs tasks_to), which cards (rules, cards), the fields its columns and rows come from, its boxes' names, lanes. null takes rows, names or lanes away.",
    args: obj(
      {
        id: s('the deck, by id or name'),
        holds: { type: 'string', enum: ['tasks', 'cards'] },
        rules: { type: 'array', items: ruleSpec, description: 'cards: which cards (replaces the rules)' },
        cards: ids('cards: cards added by hand (replaces them)'),
        col_field: { anyOf: [{ type: 'string', enum: CARD_FIELDS }, s('a made type\'s choice: "Type: Field"')] },
        row_field: { anyOf: [{ type: 'string', enum: CARD_FIELDS }, s('a made type\'s choice: "Type: Field"'), { type: 'null' }], description: 'null: no rows' },
        names: { type: ['array', 'null'], items: obj({ col: s(), row: s(), name: s(), tone: { type: 'string', enum: BOX_TONES } }, ['col', 'row']), description: "cards: its boxes' names (replaces them)" },
        lanes: { anyOf: [{ type: 'string', enum: LANES }, { type: 'null' }], description: 'tasks: lanes by who or by card; null: none' },
        tasks_to: s("switching to cards with tasks on it: 'new_deck' (a new deck of tasks next to it, with its columns) or a deck's id or name (each into the column of the same name)"),
        handle: s("with tasks_to 'new_deck': a $handle ($a…) for the new deck's id, for later ops in the batch (its name is always '<name> · tasks')"),
      },
      ['id'],
    ),
    build: updateDeck,
  },
  {
    name: 'create_deck_column',
    kind: 'deck',
    summary: "Add a column at the end of a deck's columns (at most 12).",
    args: obj({ deck: s('by id or name'), name: s(), limit: n('most tasks it should hold'), done: b('the finished column') }, ['deck', 'name']),
    build: createDeckColumn,
  },
  {
    name: 'update_deck_column',
    kind: 'deck',
    summary: "Change a deck's column: its name, its limit (null takes it away), whether it's the finished column.",
    args: obj({ deck: s('by id or name'), column: s('by id or name'), name: s(), limit: { type: ['number', 'null'], description: '1–99; null: none' }, done: b() }, ['deck', 'column']),
    build: updateDeckColumn,
  },
  {
    name: 'move_deck_column',
    kind: 'deck',
    summary: "Move a deck's column one place left or right.",
    args: obj({ deck: s('by id or name'), column: s('by id or name'), by: { type: 'string', enum: ['left', 'right'] } }, ['deck', 'column', 'by']),
    build: moveDeckColumn,
  },
  {
    name: 'update_timeline',
    kind: 'timeline',
    summary: "Change a timeline's rows: by deck, by who a task is given to, or by card. (A task's days: update_task start/due.)",
    args: obj({ id: s('the timeline'), rows: { type: 'string', enum: TIMELINE_ROWS_SAID } }, ['id', 'rows']),
    build: updateTimeline,
  },
  // S16: the agent notes (one markdown document per workspace, in every prompt): what to remember across chats.
  {
    name: 'update_notes',
    kind: 'notes',
    summary: "Change the agent notes (the workspace's memory, read at the start of every chat): add lines at the end, remove lines by their words, or replace the whole text. For lasting facts, choices and \"don't do X\" the person asks you to remember; never secrets.",
    args: obj({ add: { type: 'array', items: s(), description: 'lines to put at the end (one fact each)' }, remove: { type: 'array', items: s(), description: 'lines to take out, as the notes say them' }, text: s('the whole new notes (Markdown), replacing them; alone, without add/remove') }),
    build: updateNotes,
  },
  // S17: /dedupe's merge and the document skills' markdown documents.
  {
    name: 'merge_cards',
    kind: 'card',
    summary: 'Merge near-duplicate cards of one type into the one kept: their links, evidence, tasks, planes, packages, matrix/table/deck entries and missing fields move to it, then they are deleted. Needs why, like a delete: the person accepting the preview is the yes (D-333).',
    args: obj({ keep: s('the card that stays'), merge: ids('the cards folded into it, then deleted'), title: s('a new title for the kept card (left out: its own)') }, ['keep', 'merge']),
    build: mergeCards,
  },
  {
    name: 'create_document',
    kind: 'document',
    summary: "Write a new markdown document, the person's own, private unless share is true. Every claim about the workspace names its card (short id and title).",
    args: obj({ title: s(), text: s('the whole text, Markdown'), share: b('shared with every member (left out: private)'), handle }, ['title', 'text']),
    build: createDocument,
  },
]

export const REGISTRY: ReadonlyMap<string, OpDef> = new Map(OPS.map((o) => [o.name, o]))

export function build(ctx: OpCtx, op: string, args: unknown): Plan {
  const def = REGISTRY.get(op)
  if (!def) refuse(op, `there is no op ${op}`, `use one of ${OPS.map((o) => o.name).join(', ')}`)
  // Built against the workspace in hand's own card types (a type made earlier in the batch counts; one only shown, or
  // another workspace's, doesn't).
  return withTypesOf(ctx.ws, () => def.build(ctx, args))
}

// `$a`-style handles in args replaced by the ids made earlier in the batch (deeply, in strings that are a handle).
// `keys`: only strings under these argument names are read as handles (the agent's: a title "$a" stays text); left
// out, every string (the UI's batches).
function resolve(v: unknown, made: Record<string, string>, keys?: ReadonlySet<string>, on = !keys): unknown {
  if (typeof v === 'string') return on && v.startsWith('$') && v in made ? made[v] : v
  if (Array.isArray(v)) return v.map((x) => resolve(x, made, keys, on))
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolve(x, made, keys, keys ? keys.has(k) : true)]))
  return v
}

export type Step = { op: string; args: Record<string, unknown> }

// A batch built in order: each op sees the workspace as the ops before it left it (projected), and may name what they
// made by handle. A step that makes something and gives no handle gets `$1`, `$2`… (its place in the batch).
// `onStep(i, args)`: told before each step is built, with its args as the builder gets them (handles replaced): the
// agent's changeset (src/agent/changeset.ts) uses it to give each step its own new ids and to see what it names.
export function buildBatch(ctx: OpCtx, steps: Step[], onStep?: (i: number, args: Record<string, unknown>) => void, handleKeys?: ReadonlySet<string>): Plan[] {
  const plans: Plan[] = []
  const made: Record<string, string> = {}
  let ws = ctx.ws
  steps.forEach((step, i) => {
    const args = resolve(step.args, made, handleKeys) as Record<string, unknown>
    onStep?.(i, args)
    if (!('handle' in args)) args.handle = `$${i + 1}`
    const plan = build({ ...ctx, ws }, step.op, args)
    for (const [h, id] of Object.entries(plan.ids)) {
      if (made[h] && made[h] !== id) refuse(step.op, `the handle ${h} is used twice`, 'give each new thing its own handle')
      made[h] = id
    }
    plans.push(plan)
    ws = project(ws, [plan])
  })
  return plans
}

// S6 (pieces.ts, delete.ts, stick.ts): every write in data/pieces.ts and data/canvases.ts is a wrapper (addPiece and
// placeDocument → create_piece, placePiece/placeLens → arrange or resize through pieces.ts' place, linkLens/openPiece/
// setDocumentsSetup/renamePiece → update_piece, deletePiece/deleteCanvas → delete, addCanvas → create_canvas,
// renameCanvas → rename, moveCanvas → move_canvas, moveToCanvas → move_to_canvas, alsoOnCanvas → place_on,
// takeOffCanvas → take_off). Left: placeDocument sharing the document in the same step (documents aren't an ops
// collection yet: a plain tracked() batch, as before). The UI's drag still passes exact boxes for what follows a plane
// (it draws them while dragging); arrange and resize work them out themselves (model/pieceMoves.ts' followerMoves).

// S7 (matrix.ts, table.ts, lens.ts; pure helpers in src/model/{matrix,table,lens}.ts): every write in data/matrix.ts and
// data/table.ts is a wrapper (setSetup/setPart/setOpen → update_matrix; setTable/setTablePart/setRows → update_table,
// or the axis op when the editors' whole list is one change; addNamed/addCardEntry/addNamedRow/addCardRow/addColumn →
// axis_add; removeEntry/removeRow/removeColumn → axis_remove; renameEntry/renameRow/editColumn/setColumnWidth/
// moveColumn → axis_update; setCell → update_cell, a set with merge). create_piece takes a typed `matrix` or `table`
// (templates, axes by type/plane/cards/names, rules, columns), converted to the stored setup. Rows and columns are
// named by key or name (a card's title, a typed name, `Feature › criterion`, a column's name), ambiguous → refused with
// the candidates. A criterion is update_card's `criteria` (taking one off cascades).

// S8 (tasks.ts, deck.ts): every write in data/tasks.ts is a wrapper (addTask → create_task; updateTask/updateTasks/
// setChecks → update_task; moveTask/moveTasks → move_task, one plan for several, the UI's exact orders and lane fields
// passed as `moves`; deleteTask/deleteTasks/deleteColumn → delete; setKanbanCols → create_deck_column /
// update_deck_column / move_deck_column when the editor's list is one change, else update_deck's raw `setup.cols`;
// setKanbanRows/setKanbanSetup → update_deck; moveTasksAway → update_deck with `moves` (the UI's) or `tasks_to` (the
// model's, worked out as KanbanSetup.tsx' moveTo did); setTimeline → update_timeline; logLearned → create_evidence
// from_task). create_piece takes a typed `deck`. A column has no doc of its own: delete and rename find it by id (with
// `deck` when two decks share the id), the model by name through the column ops.
