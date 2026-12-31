// Lists kept by hand in two places agree (D-391, docs/specs/shared-code.md R4.2). firestore.rules can't import, CSS
// can't be read by WebGL, and an export has its own list of collections: where a copy can't be merged, a test holds the
// copies equal, as limits.test.ts does for the numbers. A change to one side fails here until the other follows.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ALL_TYPES, type AnyType, FEATURE_EFFORTS, FEATURE_IMPACTS, FEATURE_STATUSES, PRIORITIES, VALIDATIONS } from '../../src/model/cards'
import { CURRENCIES } from '../../src/model/values'
import { USE_IDS, AVAILABILITIES, CELL_KINDS, CONFIDENCES, DOC_COLS, DOC_KINDS, EVIDENCE_KINDS, TOTALS_AS, TOTALS_AT } from '../../src/model/shapes'
import { WS_COLLECTIONS } from '../../src/model/fromDocs'
import { SIX_COLLECTIONS } from './fixtures/sixDocs'
import { typeDef } from '../../src/model/cardTypes'
import { TYPE_TONES, TYPE_ICONS, ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { cleanCanvas, cleanCard, cleanCardType, cleanCell, cleanComparison, cleanCompetitorFeature, cleanEdge, cleanEvidence, cleanLabel, cleanOwnCard, cleanPiece, cleanPlace, cleanSpot, cleanTask, type Ids, type Raw } from '../../src/model/clean'
import { toCardsDoc, toItemDoc } from '../../src/model/cardMove'
import { KEPT } from '../../src/ops/validate'
import { BUNDLE_COLLECTIONS } from '../../src/io/bundle'
import { colors, fonts, palettes } from '../../src/styles/tokens'
import { LINK_KINDS, PICK_ORDER, READ_ORDER } from '../../src/model/edges'
import { PIECE_TONE } from '../../src/ui/foundation/pieceTone'
import { fixtureDocs, lensDocs, taskDocs } from './fixtures/ws'

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8')
const rules = read('firestore.rules')
const words = (list: string) => [...list.matchAll(/'([^']*)'/g)].map((m) => m[1])
const sorted = (a: readonly string[]) => [...a].sort()

// ---- Values: every place the rules list a field's values, against the model's list.
// `optIn(d, 'field', [...])`, every time it's written.
const optIn = (field: string) => [...rules.matchAll(new RegExp(`optIn\\([\\w.]+, '${field}', \\[([^\\]]*)\\]\\)`, 'g'))].map((m) => words(m[1]))
// `expr in [...]`, every time.
const isIn = (expr: string) => [...rules.matchAll(new RegExp(`${expr.replace(/\./g, '\\.')} in \\[([^\\]]*)\\]`, 'g'))].map((m) => words(m[1]))
// `expr.matches('a|b|c')`, every time: a rule written for what it may cost reads a list of words as one regex.
const matchesOneOf = (expr: string) => [...rules.matchAll(new RegExp(`${expr.replace(/\./g, '\\.')}\\.matches\\('([^']*)'\\)`, 'g'))].map((m) => m[1].split('|'))

const VALUES: [string, readonly string[], string[][]][] = [
  ['VALIDATIONS', VALIDATIONS, optIn('validation')],
  ['PRIORITIES', PRIORITIES, optIn('priority')],
  ['FEATURE_STATUSES', FEATURE_STATUSES, optIn('status')],
  ['FEATURE_IMPACTS', FEATURE_IMPACTS, optIn('impact')],
  ['FEATURE_EFFORTS', FEATURE_EFFORTS, optIn('effort')],
  ['AVAILABILITIES', AVAILABILITIES, optIn('availability')],
  ['CONFIDENCES', CONFIDENCES, optIn('confidence')],
  ['TOTALS_AT', TOTALS_AT, optIn('totalsAt')],
  ['TOTALS_AS', TOTALS_AS, optIn('totalsAs')],
  ['CELL_KINDS', CELL_KINDS, isIn('m.cell')],
  ['EVIDENCE_KINDS', EVIDENCE_KINDS, [words(rules.match(/ownType\(d\.nodeType\)\)\s*&& d\.kind in \[([^\]]*)\]/)?.[1] ?? '')]],
  ['DOC_KINDS', DOC_KINDS, [words(rules.match(/d\.kind in \[([^\]]*)\]\s*&& isText\(d\.title/)?.[1] ?? ''), words(rules.match(/t\.kinds\.toSet\(\)\.hasOnly\(\[([^\]]*)\]/)?.[1] ?? '')]],
  ['DOC_COLS', DOC_COLS, isIn('t.sort.col')],
  ['ALL_TYPES', ALL_TYPES, isIn('d.type')],
  ['TYPE_TONES', TYPE_TONES, matchesOneOf('d.tone')],
  ['TYPE_ICONS', TYPE_ICONS, matchesOneOf('d.icon')],
  ['USE_IDS', USE_IDS, [words(rules.match(/d\.uses\.hasOnly\(\[([^\]]*)\]\)/)?.[1] ?? '')]],
  ['CURRENCIES', CURRENCIES, isIn('d.currency')],
]

describe('value lists match firestore.rules', () => {
  for (const [name, model, found] of VALUES)
    it(name, () => {
      expect(found.length, `no list for ${name} found in firestore.rules`).toBeGreaterThan(0)
      for (const list of found) expect(sorted(list)).toEqual(sorted(model))
    })
})

// ---- Collections: what a workspace holds (fromDocs.ts) and what an export carries (io/bundle.ts) are one list, and
// the rules take it as content as Firestore keeps it: every card in `cards`, a competitor's features in `items`
// (card-types.md step 2.8, D-538 phase 4 step 4.5); threads are the listeners' only (never exported, their own rule).
// The fixtures write the six as their old collections held them (fixtures/sixDocs.ts).
const TYPE_OF_COLLECTION: Record<string, AnyType | undefined> = SIX_COLLECTIONS
const MOVED = (c: string) => !!TYPE_OF_COLLECTION[c] || c === 'competitorFeatures'
const storedIn = (c: string) => (TYPE_OF_COLLECTION[c] ? 'cards' : c === 'competitorFeatures' ? 'items' : c)
describe('collections', () => {
  const content = WS_COLLECTIONS.filter((c) => c !== 'threads')
  it('an export carries every content collection', () => expect(sorted(BUNDLE_COLLECTIONS)).toEqual(sorted(content)))
  it('the old collections are no content of the rules: read and written by none', () => {
    const known = words(rules.match(/function known\(\) \{\s*return collection in \[([^\]]*)\]/)?.[1] ?? '')
    expect(known.length).toBeGreaterThan(10)
    expect(content.filter((c) => MOVED(c) && known.includes(c))).toEqual([])
  })
  it("the rules' content shapes cover every content collection", () => {
    const at = rules.indexOf("collection == 'labels'")
    const block = rules.slice(at, rules.indexOf('}', at))
    const named = [...block.matchAll(/collection == '(\w+)'/g)].map((m) => m[1]).concat(words(block.match(/collection in \[([^\]]*)\]/)?.[1] ?? ''))
    // A collection the content match leaves out of its writes (`collection != 'x'`) is written by a match of its own.
    const own = [...new Set([...rules.matchAll(/allow (?:create|update): if collection != '(\w+)'/g)].map((m) => m[1]))]
    for (const c of own) expect(rules, c).toMatch(new RegExp(`match /${c}/\\{\\w+\\} \\{\\s*allow create`))
    expect(sorted([...named, ...own])).toEqual(sorted(content.filter((c) => !MOVED(c))))
  })
})

// ---- Fields: a cleaner (src/model/clean.ts: import, and the ops' validate) never gives a doc a field the rules
// refuse, and every field the rules take is one a cleaner gives, one the writer adds itself (validate.ts' KEPT), or
// named in the cleaner's own text. The cleaners run over the unit fixtures' docs.
const cardKeys = words(rules.match(/function cardKeys\(\) \{\s*return \[([^\]]*)\]/)?.[1] ?? '')
function allowed(coll: string): string[] {
  const at = rules.search(new RegExp(`collection (?:== '${coll}'|in \\[[^\\]]*'${coll}'[^\\]]*\\])`))
  if (at < 0) throw new Error(`no shape for ${coll} in firestore.rules`)
  // Up to the next collection's line: its own `onlyKeys(...)`, or its valid function's `d.keys().hasOnly([...])`.
  const line = rules.slice(at, rules.indexOf('\n        ||', at + 1) > 0 ? rules.indexOf('\n        ||', at + 1) : rules.indexOf(';', at))
  const m = line.match(/onlyKeys\(d, (cardKeys\(\)(?:\.concat\(\[([^\]]*)\]\))?|\[([^\]]*)\])\)/)
  if (m) return m[1].startsWith('cardKeys') ? [...cardKeys, ...words(m[2] ?? '')] : words(m[3] ?? '')
  const fn = line.match(/(valid\w+)\(/)?.[1]
  const body = fn ? rules.slice(rules.indexOf(`function ${fn}(`)) : ''
  const own = body.match(/d\.keys\(\)\.hasOnly\(\[([^\]]*)\]\)/)
  if (!own) throw new Error(`no field list for ${coll}`)
  return words(own[1])
}
const ids: Ids = {
  card: (old) => (typeof old === 'string' ? { id: old, type: 'idea' } : undefined),
  piece: (old) => (typeof old === 'string' ? old : undefined),
  doc: (old) => (typeof old === 'string' ? old : undefined),
}
const clean = (coll: string, raw: Raw): Record<string, unknown> | null | undefined => {
  const type = TYPE_OF_COLLECTION[coll]
  if (type) return cleanCard(type, toCardsDoc(type, raw), 0)
  if (coll === 'labels') return cleanLabel(raw, 0)
  if (coll === 'pieces') return cleanPiece(raw, 0, ids)
  if (coll === 'edges') return cleanEdge(raw)
  if (coll === 'evidence') return cleanEvidence(raw, 0, ids)
  if (coll === 'competitorFeatures') return cleanCompetitorFeature(raw, 0)
  if (coll === 'comparisons') return cleanComparison(raw, 0)
  if (coll === 'places') return cleanPlace(raw, 0)
  if (coll === 'tasks') return cleanTask(raw, 0)
  if (coll === 'cells') return cleanCell(raw, 0)
  if (coll === 'canvases') return cleanCanvas(raw, 0)
  if (coll === 'pieceSpots') return cleanSpot(raw, 0)
  return undefined
}
const keptFor = (coll: string) => Object.keys(KEPT[TYPE_OF_COLLECTION[coll] ? 'card' : coll] ?? {})

// A cleaner's own text: a field the fixtures' docs don't hold still counts as handled when the cleaner names it.
const cleanSrc = read('src/model/clean.ts')
const CLEANER: Record<string, string> = { labels: 'cleanLabel', pieces: 'cleanPiece', edges: 'cleanEdge', evidence: 'cleanEvidence', competitorFeatures: 'cleanCompetitorFeature', comparisons: 'cleanComparison', places: 'cleanPlace', tasks: 'cleanTask', cells: 'cleanCell', canvases: 'cleanCanvas', pieceSpots: 'cleanSpot' }
function named(coll: string): Set<string> {
  const at = cleanSrc.indexOf(`export function ${TYPE_OF_COLLECTION[coll] ? 'cleanCard' : CLEANER[coll]}(`)
  const body = cleanSrc.slice(at, cleanSrc.indexOf('\nexport function ', at + 1))
  const out = new Set([...body.matchAll(/\b([A-Za-z]\w*)\s*[:,]/g)].map((m) => m[1]))
  // `...times(d, now)` gives both dates.
  if (body.includes('times(')) for (const k of ['createdAt', 'updatedAt']) out.add(k)
  // A card's fields are named by its type (D-499: cleanCard reads them from model/cardTypes.ts).
  const type = TYPE_OF_COLLECTION[coll]
  if (type) {
    const t = typeDef(type)
    for (const k of ['title', 'body', ...t.fields.map((f) => f.key), ...t.lists.filter((l) => l.scored).map((l) => l.key)]) out.add(k)
    if (t.abilities.status || t.abilities.plan) out.add('validation')
  }
  return out
}

describe("a cleaner's fields are the rules' fields", () => {
  const emitted = new Map<string, Set<string>>()
  // The six as kept (cleanCard gives the `cards` shape) and a competitor's features as they are written: turned at the
  // door (ops/firestore.ts), as model/cardMove.ts does.
  const stored = (coll: string, d: Record<string, unknown> | null | undefined) =>
    !d ? {} : TYPE_OF_COLLECTION[coll] ? d : coll === 'competitorFeatures' ? toItemDoc(d) : d
  for (const docs of [fixtureDocs(), lensDocs(), taskDocs()])
    for (const [coll, list] of Object.entries(docs))
      for (const raw of list as Raw[]) for (const k of Object.keys(stored(coll, clean(coll, raw)))) emitted.set(coll, (emitted.get(coll) ?? new Set()).add(k))
  const colls = [...emitted.keys()].filter((c) => c !== 'threads')
  it('the fixtures reach the cleaners', () => expect(colls.length).toBeGreaterThan(8))
  for (const coll of colls) {
    it(`${coll}: nothing the rules refuse`, () => {
      const ok = new Set(allowed(storedIn(coll)))
      expect([...emitted.get(coll)!].filter((k) => !ok.has(k))).toEqual([])
      // What the writer adds itself is allowed too.
      const kept = MOVED(coll) ? Object.keys(stored(coll, Object.fromEntries(keptFor(coll).map((k) => [k, 1])))) : keptFor(coll)
      expect(kept.filter((k) => !ok.has(k) && !(TYPE_OF_COLLECTION[coll] && k === 'memberIds'))).toEqual([])
    })
    // `cards` and `items` both ways: the describe below.
    if (!MOVED(coll)) it(`${coll}: every field the rules take is handled`, () => {
      const handled = new Set([...emitted.get(coll)!, ...keptFor(coll), ...named(coll)])
      expect(sorted(allowed(coll).filter((k) => !handled.has(k)))).toEqual([])
    })
  }
})

// ---- Tokens: src/styles/tokens.ts is what WebGL and the agent's picture read; tokens.css is the truth (D-325).
describe('tokens.ts mirrors tokens.css', () => {
  const css = read('src/styles/tokens.css')
  const lightAt = css.indexOf("\n:root[data-theme='light'] {")
  const dark = css.slice(0, lightAt)
  const light = css.slice(lightAt)
  const token = (block: string, name: string) => block.match(new RegExp(`^\\s*--${name}:\\s*([^;]+);`, 'm'))?.[1].trim()
  const ACCENTS = ['magenta', 'cyan', 'yellow', 'blue', 'green'] as const
  it('the page, the text greys and the accents, dark', () => {
    expect(colors.bg).toBe(token(dark, 'bg'))
    expect(colors.fg).toBe(token(dark, 'fg'))
    expect(colors.fgDim).toBe(token(dark, 'fg-dim'))
    for (const a of ACCENTS) expect(colors[a], a).toBe(token(dark, `accent-${a}`))
    for (const a of ACCENTS) expect(palettes.dark[a], a).toBe(token(dark, `accent-${a}`))
  })
  it('the page and the accents, light', () => {
    expect(palettes.light.bg).toBe(token(light, 'bg'))
    for (const a of ACCENTS) expect(palettes.light[a], a).toBe(token(light, `accent-${a}`))
  })
  it('the fonts', () => {
    expect(token(dark, 'font-mono')).toContain(`'${fonts.mono}'`)
    expect(token(dark, 'font-display')).toContain(`'${fonts.display}'`)
  })
})

// ---- Link kinds: one record in model/edges.ts (D-394); its two other orders name the same kinds, each once, and every
// group and every piece kind's colour is a token that exists.
describe('link kinds and piece colours', () => {
  const css = read('src/styles/tokens.css')
  const kinds = LINK_KINDS.map((k) => k.kind)
  it('the agent picks from, and reads in the order of, the same kinds', () => {
    expect(sorted(PICK_ORDER)).toEqual(sorted(kinds))
    expect(sorted(READ_ORDER)).toEqual(sorted(kinds))
    expect(new Set(kinds).size).toBe(kinds.length)
  })
  it("a group's colour is a token", () => {
    for (const k of LINK_KINDS) expect(css, k.group).toContain(`--link-${k.group}:`)
  })
  it("a piece kind's colour is a token", () => {
    for (const [kind, tone] of Object.entries(PIECE_TONE)) expect(css, kind).toContain(`${tone.slice(4, -1)}:`)
  })
})

// ---- A workspace's own types, their cards and the list rows kept apart (D-499 phase 2, D-502; the card types' fix
// plan, P2): what the cleaners give is what the rules take, both ways.
describe("own types, cards and items: the cleaners' fields are the rules' fields", () => {
  const typeMatch = rules.slice(rules.indexOf('match /cardTypes/{tid} {'))
  const typeKeys = words(typeMatch.match(/request\.resource\.data\.keys\(\)\.hasOnly\(\[([^\]]*)\]\)/)?.[1] ?? '')
  const fieldKeys = words(rules.slice(rules.indexOf('function validTypeField(')).match(/f\.keys\(\)\.hasOnly\(\[([^\]]*)\]\)/)?.[1] ?? '')
  const itemValueKeys = words(rules.slice(rules.indexOf('function validItem(')).match(/d\.values\.keys\(\)\.hasOnly\(\[([^\]]*)\]\)/)?.[1] ?? '')
  const ownTypesSrc = read('src/model/ownTypes.ts')
  const opsSrc = read('src/ops/cardTypes.ts')
  const rawType = { id: 'ct-partner', name: 'Partner', plural: 'Partners', tone: 'gold', icon: 'truck', meaning: 'Helps deliver it.', bundle: 'sales', letter: 'p', question: 'Who helps?', hint: 'How they help.', places: ['where'], createdAt: 1, createdBy: 'u', updatedAt: 2, fields: [{ key: 'amount', label: 'Amount', kind: 'number', show: 'face' }, { key: 'size', label: 'Size', kind: 'choice', options: ['S', 'M'], show: 'panel' }, { key: 'where', label: 'Where', kind: 'choices' }] }

  it('the rules list the keys', () => {
    expect(typeKeys.length).toBeGreaterThan(5)
    expect(fieldKeys.length).toBeGreaterThan(2)
    expect(itemValueKeys.length).toBeGreaterThan(2)
  })
  it('cardTypes: nothing the rules refuse, every field the rules take handled', () => {
    const out = cleanCardType(rawType, 0)!
    expect(Object.keys(out).filter((k) => !typeKeys.includes(k))).toEqual([])
    // What the cleaner doesn't give (who made it, when it changed) the ops write themselves.
    const handled = (k: string) => k in out || new RegExp(`\\b${k}\\b`).test(opsSrc)
    expect(typeKeys.filter((k) => !handled(k))).toEqual([])
  })
  it("a type's field: the rules' entry is the model's StoredField", () => {
    const stored = ownTypesSrc.match(/export type StoredField = \{([^}]*)\}/)?.[1] ?? ''
    const modelKeys = [...stored.matchAll(/(\w+)\??:/g)].map((m) => m[1])
    expect(sorted(fieldKeys)).toEqual(sorted(modelKeys))
    const out = cleanCardType(rawType, 0)!
    for (const f of out.fields as Record<string, unknown>[]) expect(Object.keys(f).filter((k) => !fieldKeys.includes(k))).toEqual([])
  })
  it("cards: an own type's card and one of the six, nothing the rules refuse", () => {
    const ok = new Set(allowed('cards'))
    // An own type's card is cleaned against its type (P4): here one with a number field `amount`.
    const partner = ownTypeDef({ id: 'ct-partner', name: 'Partner', tone: 'gold', fields: [{ key: 'amount', label: 'Amount', kind: 'number' }] } as CardTypeDoc)
    const own = cleanOwnCard({ id: 'o1', type: 'ct-partner', title: 'PrintCo', body: 'n', x: 0, y: 0, tags: ['a'], folded: true, values: { amount: 3 }, createdAt: 1, updatedAt: 1 }, 0, partner)!
    const pack = cleanOwnCard({ id: 'f1', type: 'feature', title: 'Pickup', x: 0, y: 0, values: { priority: 'P1', status: 'idea', impact: 'high', effort: 'S' }, criteria: [{ id: 'c1', text: 'fast' }], createdAt: 1 }, 0)!
    expect(Object.keys(own).filter((k) => !ok.has(k))).toEqual([])
    expect(Object.keys(pack).filter((k) => !ok.has(k))).toEqual([])
    // An own type's card carries no status (its abilities are the plainest): the cleaner never gives one.
    expect('validation' in cleanOwnCard({ id: 'o2', type: 'ct-partner', title: 'x', x: 0, y: 0, validation: 'testing' }, 0, partner)!).toBe(false)
  })
  it("items: a competitor's feature row, nothing the rules refuse, every value the rules take given", () => {
    const row = toItemDoc({ competitorId: 'r1', ...cleanCompetitorFeature({ name: 'Order ahead', description: 'd', category: 'ordering', availability: 'free', url: 'https://x.io', createdAt: 1, updatedAt: 2 }, 0) })
    expect(Object.keys(row).filter((k) => !allowed('items').includes(k))).toEqual([])
    expect(sorted(Object.keys(row.values as object))).toEqual(sorted(itemValueKeys))
  })
})
