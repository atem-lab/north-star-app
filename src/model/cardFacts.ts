// What a card says besides its title (D-152, D-205), as the old board's useBoardItems did: the head right of its type
// (a status, a competitor's regions, a feature's priority), its evidence as cells, and the facts line. Counts that come
// from links (D-207): how many solve a problem, compete, are tagged for a customer; a card's customers by name. Its
// tasks on any kanban, finished and all (D-254), kept apart so the line's cut never hides them.
import { ageWord, daysSince, meaningOf } from './stage'
import { countFor, countWorld, type Counted, type CountWorld } from './counts'
import type { ListRow } from './ownTypes'
import { ALL_TYPES, type Card } from './cards'
import { hasRole, typeCan, typeDef, typeOfRole, type CardTypeDef } from './cardTypes'
import type { WorkspaceData } from '../data/workspaceData'
import { FOR, type Edge } from './edges'
import { packageTree } from './cardInside'
import { plural } from './words'
import { valueText } from './values'

export type Proof = { supports: number; contradicts: number; clash: boolean }
// `clash`: the status and the evidence disagree (also with no evidence at all), the head in magenta.
// `planes`: how many planes it's on, when more than one (D-281).
// `counted`: what its type counts (D-536), each with the cards behind it; `progress`: done of all of what it holds or its
// parts (step 4).
export type Facts = { head?: string; clash?: boolean; proof?: Proof; meta: string; sure?: string; tasks?: { done: number; all: number }; planes?: number; counted?: Counted[]; progress?: { done: number; all: number; cards: Counted } }

// Where it operates: `US · Germany +1` (D-145).
const regionText = (regions: string[] | undefined) =>
  regions?.length ? regions.slice(0, 2).join(' · ') + (regions.length > 2 ? ` +${regions.length - 2}` : '') : undefined

// The face's head (D-499 §4): the field its type puts there, as the card holds it (the six's on the card, a workspace's
// own in `values`); a list as its first two and how many more. The status is the caller's: it has its evidence.
function valueOf(c: Card, def: CardTypeDef, key: string): string | undefined {
  const v = def.fixed ? (c as unknown as Record<string, unknown>)[key] : c.values?.[key]
  if (Array.isArray(v)) return regionText(v.map(String))
  if (v === undefined || v === null || v === '') return undefined
  // An own type's money and dates as its rows say them (D-538 step 1.5: by the badge or at the foot too).
  const kind = def.fixed ? undefined : def.fields.find((f) => f.key === key)?.kind
  return kind === 'money' || kind === 'date' ? valueText(kind, v as string | number) : String(v)
}
const headOf = (c: Card, def: CardTypeDef) => (def.face.head ? valueOf(c, def, def.face.head) : undefined)

// The face's foot (§4.2, D-499 step 3.6): its fields that hold a value, each in its look (`planned · impact high`),
// first on the facts line.
function footOf(c: Card, def: CardTypeDef): string {
  return def.face.foot
    .flatMap((key) => {
      const v = valueOf(c, def, key)
      if (!v) return []
      const label = def.fields.find((f) => f.key === key)?.label ?? key
      return [def.face.looks?.[key] === 'word' ? v : `${label} ${v}`]
    })
    .join(' · ')
}

// How long a card has stood in a stage that is under way (D-536), from when it moved there; none before it ever moved,
// under a day, or in a stage not started, done or stopped.
function ageOf(c: Card, def: CardTypeDef): string | undefined {
  const value = def.stage!.key === 'validation' ? c.validation : valueOf(c, def, def.stage!.key)
  if (meaningOf(def.stage, value) !== 'going') return undefined
  const days = daysSince(c.stageAt, Date.now())
  return days ? ageWord(days) : undefined
}

export function factsOf(cards: Card[], data: Pick<WorkspaceData, 'evidence' | 'competitorFeatures' | 'edges'> & { listRows?: readonly ListRow[]; all?: readonly Card[] }, tasks?: Map<string, { done: number; all: number }>, planes?: Map<string, number>, filling = false): Map<string, Facts> {
  const { edges } = data
  // What types count (D-536) reads every card's links and rows: made once, only when a type here counts.
  let world: CountWorld | undefined
  const count = (id: string, kind: string, dir: 'from' | 'to') => edges.filter((e) => e.kind === kind && (dir === 'from' ? e.fromId : e.toId) === id).length
  const linkedTo = (id: string, other: string) =>
    edges.filter((e) => e.kind !== FOR && ((e.fromId === id && e.toType === other) || (e.toId === id && e.fromType === other))).length
  // The customers it's for (D-044), as `[Owners]`: the cards of the type whose role is `who`.
  const names = new Map(cards.filter((c) => hasRole(c.type, 'who')).map((c) => [c.id, c.title || 'Untitled']))
  const forOf = (id: string) =>
    edges
      .filter((e) => e.kind === FOR && e.fromId === id && hasRole(e.toType, 'who'))
      .map((e) => `[${names.get(e.toId) ?? '?'}]`)
      .join(' ')
  const line = (...parts: string[]) => parts.filter(Boolean).join('   ')
  const learned = new Map<string, { supports: number; contradicts: number }>()
  for (const e of data.evidence) {
    const t = learned.get(e.nodeId) ?? { supports: 0, contradicts: 0 }
    t[e.stance === 'supports' ? 'supports' : 'contradicts']++
    learned.set(e.nodeId, t)
  }
  const featureCount = new Map<string, number>()
  for (const f of data.competitorFeatures) featureCount.set(f.competitorId, (featureCount.get(f.competitorId) ?? 0) + 1)
  const n = plural
  const inside = (c: Card) => packageTree(c, cards, edges).map((r) => r.card)

  const out = new Map<string, Facts>()
  for (const c of cards) {
    // Status and evidence (D-137): `!` when they disagree.
    const t = learned.get(c.id)
    const v = c.validation
    // While the fill comes (D-466) the evidence isn't here: no `!` for what can't be read yet.
    const clash = !filling && !!v && ((v === 'validated' && (!t || t.supports === 0 || t.contradicts > t.supports)) || (v === 'invalidated' && (!t || t.contradicts === 0)))
    const def = typeDef(c.type)
    const said = def.face.head === 'validation' ? (v ? `${v}${clash ? ' !' : ''}` : undefined) : headOf(c, def)
    // How long it has been under way where the badge says it is (D-536): `proposal · 12d`.
    const age = def.stage && def.face.head === def.stage.key ? ageOf(c, def) : undefined
    const head = said && age ? `${said} · ${age}` : said
    const status = { head, clash, proof: t ? { ...t, clash } : undefined }
    const foot = footOf(c, def)
    // The line is written for what the type is for (D-499, §4.5); a type with none has only its customers.
    switch (def.role) {
      case 'who':
        out.set(c.id, { ...status, meta: line(foot, `${count(c.id, FOR, 'to')} tagged for them`) })
        break
      case 'pain': {
        const rivals = count(c.id, 'competes-with', 'to') + count(c.id, 'competes-with', 'from')
        out.set(c.id, { ...status, meta: line(foot, `${count(c.id, 'solves', 'to')} solve it · vs ${rivals}`, forOf(c.id)) })
        break
      }
      case 'bet': {
        const build = typeOfRole('build')
        out.set(c.id, { ...status, meta: line(foot, `solves ${count(c.id, 'solves', 'from')}${build ? ` · ${n(linkedTo(c.id, build.id), build.name, build.plural)}` : ''}`, forOf(c.id)) })
        break
      }
      case 'rival': {
        const rivals = new Set(edges.filter((e) => e.kind === 'competes-with' && (e.fromId === c.id || e.toId === c.id)).map((e) => (e.fromId === c.id ? e.toId : e.fromId)))
        // (one like it may be tested too, D-525)
        out.set(c.id, { ...(def.abilities.status ? status : { head }), meta: line(foot, filling ? `vs ${rivals.size}` : `vs ${rivals.size} · ${n(featureCount.get(c.id) ?? 0, 'feature')}`, forOf(c.id)) })
        break
      }
      case 'build':
        out.set(c.id, { head, meta: line(foot, forOf(c.id)) })
        break
      case 'group': {
        // Its rating and how sure we are (D-239), with what it holds (below).
        out.set(c.id, { head: [c.impact && `impact ${c.impact}`, c.effort].filter(Boolean).join(' · ') || undefined, meta: '' })
        break
      }
      default:
        out.set(c.id, { ...status, meta: line(foot, forOf(c.id)) })
    }
    // What a card that holds others holds (D-239; any type that can, D-525): by type, the six in chain order, then a
    // workspace's own as met (an `unknown type` too), its members' parts with them.
    if (def.abilities.holds) {
      const held = inside(c)
      const f = out.get(c.id)!
      const what = [...new Set<string>([...ALL_TYPES, ...held.map((k) => k.type)])]
        .map((t) => [typeDef(t as Card['type']), held.filter((k) => k.type === t).length] as const)
        .filter(([, k]) => k)
        .map(([t, k]) => n(k, t.name, t.plural))
        .join(' · ')
      f.meta = line(what || (f.meta ? '' : 'nothing inside'), f.meta)
      // In its panel only: the card has no room; `!` on it when something it holds is invalidated (D-239; any type that
      // holds and plans, D-538 step 1.6).
      if (def.abilities.plan) {
        const sure = confidenceOf(held)
        f.sure = `confidence ${sure.level}`
        f.clash = f.clash || sure.level === 'broken'
      }
    }
    // What its type counts (D-536): worked out now, from what is linked to it, held or listed in it.
    if (def.counts?.length) {
      // Over every card of the workspace (`all`), not only those drawn here: a request on another plane counts too.
      world ??= countWorld(data.all ?? cards, edges, data.listRows)
      out.get(c.id)!.counted = def.counts.map((k) => countFor(c, k, world!, def))
    }
    // How far along what is inside it is (D-536 step 4): done of all, by the stage of the cards it holds or its parts,
    // when they have one and no count of its own says it; every type alike (D-538 step 1.6: a package of features, a
    // feature of parts).
    const within = def.abilities.holds ? ('members' as const) : def.abilities.parts ? ('parts' as const) : undefined
    if (within && !def.counts?.some((k) => k.what === 'done' && k.over === within)) {
      world ??= countWorld(data.all ?? cards, edges, data.listRows)
      const p = countFor(c, { what: 'done', over: within }, world, def)
      if (p.cards.some((k) => typeDef(k.type).stage)) out.get(c.id)!.progress = { done: p.n, all: p.cards.length, cards: p }
    }
    const t2 = tasks?.get(c.id)
    if (t2) out.get(c.id)!.tasks = t2
    const on = planes?.get(c.id)
    if (on && on > 1) out.get(c.id)!.planes = on
  }
  return out
}

// How sure we are of a feature or a package: one rule (D-253, D-271; D-138's), used by its panel, a package's facts, a
// kanban's sheets and the suggested order. Of the customers, problems and ideas it rests on (a feature: the ideas linked to
// it and the problems they solve, or its parent's when it has none; a package: what it holds, D-239), validated counts
// 2, testing 1, anything else 0; the share of the most it could be: ≥ 0.75 high, ≥ 0.34 medium, else low. Nothing
// behind it: low. Anything there invalidated: `broken` (`!`, and a score of 0).
export type Sure = 'high' | 'medium' | 'low' | 'broken'
export type Confidence = { level: Sure; why: string }
// What counts is a card tested with evidence: of a type with a status (D-137).
const RATED = (k: Card) => typeCan(k.type, 'status')
export function confidenceOf(held: Card[]): Confidence {
  const rated = [...new Map(held.filter(RATED).map((k) => [k.id, k])).values()]
  if (!rated.length) return { level: 'low', why: 'nothing behind it yet' }
  const out = rated.find((k) => k.validation === 'invalidated')
  if (out) return { level: 'broken', why: `"${out.title || `untitled ${out.type}`}" is invalidated` }
  const validated = rated.filter((k) => k.validation === 'validated').length
  const testing = rated.filter((k) => k.validation === 'testing').length
  const share = (2 * validated + testing) / (2 * rated.length)
  const guess = rated.length - validated - testing
  const why = `of the ${rated.length} it rests on: ${[validated && `${validated} validated`, testing && `${testing} testing`, guess && `${guess} still a guess`].filter(Boolean).join(', ')}`
  return { level: share >= 0.75 ? 'high' : share >= 0.34 ? 'medium' : 'low', why: rated.length === 1 ? why.replace('of the 1 it rests on', 'what it rests on') : why }
}

// What a planned card rests on (see confidenceOf), one rule for every type by what it can do (D-538 step 1.6): a card
// that holds others on what it holds; one with a plan on the tested cards linked to it (by any link but `for` and `part
// of`: a feature's ideas, D-499) and the tested cards those solve. Others rest on nothing here.
export function backing(c: Card, cards: Card[], edges: Edge[]): { on: Card; edge: Edge; solves: Card[] }[] {
  const tested = (t: string) => typeCan(t, 'status')
  const byId = new Map(cards.map((x) => [x.id, x]))
  return edges
    .filter((e) => e.kind !== FOR && e.kind !== 'part-of' && ((e.fromId === c.id && tested(e.toType)) || (e.toId === c.id && tested(e.fromType))))
    .flatMap((edge) => {
      const on = byId.get(edge.fromId === c.id ? edge.toId : edge.fromId)
      if (!on) return []
      const solves = edges.filter((s) => s.kind === 'solves' && s.fromId === on.id && tested(s.toType)).flatMap((s) => byId.get(s.toId) ?? [])
      return [{ on, edge, solves }]
    })
}
function restsOn(c: Card, cards: Card[], edges: Edge[]): Card[] {
  if (typeCan(c.type, 'holds')) return packageTree(c, cards, edges).map((r) => r.card)
  if (!typeCan(c.type, 'plan')) return []
  const byId = new Map(cards.map((x) => [x.id, x]))
  const ideas = backing(c, cards, edges)
  if (!ideas.length) {
    // A part with nothing of its own rests on what its parent rests on (D-221's "what its parent rests on").
    const parent = edges.find((e) => e.kind === 'part-of' && e.fromId === c.id)
    const p = parent && byId.get(parent.toId)
    return p && p.type === c.type ? restsOn(p, cards, edges.filter((e) => e !== parent)) : []
  }
  return ideas.flatMap((i) => [i.on, ...i.solves])
}

// A planned card's confidence (a feature's, a package's, any type's with a plan); others have none.
export const confidenceFor = (c: Card, cards: Card[], edges: Edge[]): Confidence | undefined =>
  typeCan(c.type, 'plan') ? confidenceOf(restsOn(c, cards, edges)) : undefined

// The suggested order (D-138, D-271): impact × confidence ÷ effort, each 1–3; 0 when it rests on something invalidated;
// null until impact and effort are both set (not rated). Rated cards in thirds, best first, as P1–P3; equal scores alike.
const STEP: Record<string, number> = { low: 1, medium: 2, high: 3, S: 1, M: 2, L: 3 }
export function scoreOf(c: Card, sure: Sure | undefined): number | null {
  if (!c.impact || !c.effort) return null
  if (sure === 'broken') return 0
  return (STEP[c.impact] * STEP[sure ?? 'low']) / STEP[c.effort]
}
export type Ranked = { card: Card; score: number; sure: Confidence; suggested: 'P1' | 'P2' | 'P3' }
export function suggestedOrder(list: Card[], cards: Card[], edges: Edge[]): Ranked[] {
  const rated = list.flatMap((card) => {
    const sure = confidenceFor(card, cards, edges) ?? confidenceOf([])
    const score = scoreOf(card, sure.level)
    return score === null ? [] : [{ card, score, sure }]
  })
  rated.sort((a, b) => b.score - a.score || (a.card.title || '').localeCompare(b.card.title || ''))
  const n = rated.length
  // Its third by its place; a score equal to the one before it takes that one's.
  const out: Ranked[] = []
  rated.forEach((r, i) => {
    const third = (Math.min(2, Math.floor((3 * i) / n)) + 1) as 1 | 2 | 3
    const prev = out[i - 1]
    out.push({ ...r, suggested: prev && prev.score === r.score ? prev.suggested : (`P${third}` as Ranked['suggested']) })
  })
  return out
}
