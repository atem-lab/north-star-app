// The workspace's own card types as the agent reads them (D-502, D-517; docs/specs/card-types.md §7.1), from the
// workspace read (`cardTypes`): never what the app keeps of another workspace or of a preview dropped. What each is for,
// its fields, what it holds and how it links; a card's fields by their labels; the links a card's type needs and it lacks.
// Pure: no React, no Firebase.
import { aType, findType, inFlow, typeOfRole, type CardTypeDef, type TypeRelation } from '../../model/cardTypes'
import type { Card } from '../../model/cards'
import type { Edge } from '../../model/edges'
import { isOwnTypeId, OWN_LIST, ownTypeDef, PLAN_KEYS } from '../../model/ownTypes'
import { a } from '../../model/words'
import { countWords as countSaidOf } from '../../model/counts'
import { currencyNow } from '../../model/values'
import { estimateTokens, oneLine, q } from './text'
import type { ReadWs } from './types'
import { isSixId } from '../../model/packs/founder'

// In the flow's order (D-517): each after those it links to, else as made.
export function readOwnTypes(ws: Pick<ReadWs, 'cardTypes'>): CardTypeDef[] {
  return inFlow(
    (ws.cardTypes ?? [])
      .filter((d) => d && isOwnTypeId(d.id) && typeof d.name === 'string')
      .sort((x, y) => (x.createdAt ?? 0) - (y.createdAt ?? 0))
      .map(ownTypeDef),
  )
}

// A field: its label, and a choice's values or its kind, each on one line and cut (several values given to pick from:
// `(choices of a|b)`, D-538); its group when it has one; then its key (`=amount`), which update_card_type's steps name it by.
const valuesSaid = (f: CardTypeDef['fields'][number]) => (f.options ?? []).slice(0, 12).map((o) => oneLine(o, 30)).join('|')
const fieldWords = (f: CardTypeDef['fields'][number]) =>
  `${f.kind === 'choice' ? `${oneLine(f.label, 30)} [${valuesSaid(f)}]` : f.kind === 'choices' && f.options?.length ? `${oneLine(f.label, 30)} (choices of ${valuesSaid(f)})` : `${oneLine(f.label, 30)} (${f.kind}${f.places ? ', places: Europe holds Germany' : ''})`}${f.group ? ` in "${oneLine(f.group, 30)}"` : ''} =${oneLine(f.key, 30)}`

// Its list inside (phase 4.2): what a row is, its fields (create_list_row's values).
const listWords = (t: CardTypeDef) => {
  const l = t.lists.find((x) => x.key === OWN_LIST)
  const to = l?.compares && findType(l.compares)
  return l ? ` · a list of ${oneLine(l.many, 30)} inside (rows: name${(l.fields ?? []).map((f) => `, ${fieldWords(f)}`).join('')})${to ? `, each compared with a ${oneLine(to.name, 30)} card (a row's ours)` : ''}` : ''
}

// The types it links to, by id, with the kind of link; `needed` when every card of it needs one.
const linkWords = (t: CardTypeDef) => (t.relations.length ? ` · links to: ${t.relations.map((r) => `${r.to} (${r.kind}${r.expected ? ', needed' : ''})`).join(', ')}` : '')

// Where its cards are (D-536): its stage field, each value's meaning.
const stageWords = (t: CardTypeDef) => (t.stage && !isSixId(t.id) ? ` · stage: ${t.stage.key} (${t.stage.values.map((v) => `${oneLine(v.value, 30)} ${v.means}`).join(', ')})` : '')
// What its cards count (D-536): worked out when read, never set.
const countWords = (t: CardTypeDef) => (t.counts?.length ? ` · counts, worked out, never set: ${t.counts.map((c) => `${countSaidOf(c, t)} (${c.what} over ${c.over}${c.kind ? ` ${c.kind}` : ''}${c.of ? ` of ${c.of}` : ''}${c.field ? ` ${c.field}` : ''}${c.open ? ', open only' : ''})`).join(', ')}` : '')
const short = (t: CardTypeDef) => `${t.id} ${q(t.name, 30)}${t.meaning ? ` (${q(t.meaning, 120)})` : ''}`
// Its face (D-538 step 1.5): what stands by the badge, the rows, the foot, each with its look when not the first, and a
// wide card; only what its own fields put there.
function faceWords(t: CardTypeDef): string {
  if (isSixId(t.id)) return ''
  const label = (k: string) => t.fields.find((f) => f.key === k && !f.given)
  const said = (k: string) => {
    const f = label(k)
    return f ? `${oneLine(f.label, 30)}${t.face.looks?.[k] ? ` (${t.face.looks[k]})` : ''}` : ''
  }
  const head = t.face.head && t.face.head !== t.stage?.key ? said(t.face.head) : ''
  const rows = t.face.rows.map(said).filter(Boolean)
  const foot = t.face.foot.map(said).filter(Boolean)
  const parts = [head && `by the badge ${head}`, rows.length && `rows ${rows.join(', ')}`, foot.length && `foot ${foot.join(', ')}`, t.face.wide && 'wide'].filter(Boolean)
  return parts.length ? ` · face: ${parts.join('; ')}` : ''
}
// Its own fields; those it is given are said as one thing.
const own = (t: CardTypeDef) => t.fields.filter((f) => !f.given)
// What a planned type is rated by (D-523; D-538 phase 4: the fields its plan chose), each with its values.
const planWords = (t: CardTypeDef) =>
  PLAN_KEYS.flatMap((k) => {
    const f = t.fields.find((x) => x.key === k)
    return f ? [`${k} ${(f.options ?? []).join('|')}`] : []
  }).join(', ')
export const typeText = (t: CardTypeDef) => `${short(t)}${t.role ? ` · like ${aType(typeOfRole(t.role)!.id)}${t.role === 'who' ? ': others are for it' : ''}` : ''}${own(t).length ? ` fields: ${own(t).map(fieldWords).join(', ')}` : ''}${t.abilities.plan ? ` · planned: ${planWords(t)}` : ''}${t.abilities.status ? ' · tested: fields.validation hypothesis|testing|validated|invalidated, evidence for and against' : ''}${t.abilities.holds ? ' · holds cards (fields.memberIds)' : ''}${!isSixId(t.id) && t.lists.some((l) => l.scored) ? ' · judged on must-haves (fields.criteria, at most 8; a matrix unfolds them)' : ''}${t.abilities.parts && !isSixId(t.id) ? ' · has parts (part-of links to its own type)' : ''}${faceWords(t)}${stageWords(t)}${countWords(t)}${t.lists.some((l) => l.matches) ? ' · has features as a competitor does (create_competitor_feature)' : ''}${listWords(t)}${linkWords(t)}`

// What the map says of them: each on a line, whole; past this many tokens only what each is and its links, and `get`
// with a type's id says the rest.
const TYPES_TOKENS = 1500
export function typesBlock(own: readonly CardTypeDef[]): string[] {
  if (!own.length) return []
  const head = "Card types of this workspace's own (beside the six)"
  const whole = [`${head}:`, ...own.map((t) => `- ${typeText(t)}`)]
  if (estimateTokens(whole.join('\n')) <= TYPES_TOKENS) return whole
  return [`${head}; get(a type's id) for its fields:`, ...own.map((t) => `- ${short(t)}${linkWords(t)}`)]
}

// A card's own fields by their labels (`Decision go`): those on its face, or all of them. Nothing for one left empty.
export function fieldsSaid(c: Card, own: ReadonlyMap<string, CardTypeDef>, o: { all?: boolean; max?: number } = {}): string[] {
  const t = own.get(c.type)
  if (!t) return []
  return t.fields
    // A plan or a status is said with the six's (lines.ts).
    // On its face (D-538 step 1.5): by the badge (its stage said with the six's), a row, the foot.
    .filter((f) => !f.given && (o.all || t.face.rows.includes(f.key) || t.face.foot.includes(f.key) || (t.face.head === f.key && f.key !== t.stage?.key)))
    .flatMap((f) => {
      const v = c.values?.[f.key]
      // Money exact, with the workspace's currency (D-536): the agent compares and adds, never reads `€18K`.
      // Several values one after another (D-538).
      return v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) ? [] : [`${oneLine(f.label, 30)} ${oneLine(Array.isArray(v) ? v.join(', ') : String(v), o.max ?? 40)}${f.kind === 'money' && typeof v === 'number' ? ` ${currencyNow()}` : ''}`]
    })
}

// The links a card's type needs and this card lacks (D-517; the six's `expected` ones alike), to types still there.
export function linksLacking(c: Card, links: readonly Edge[], cards: ReadonlyMap<string, Card>, own: ReadonlyMap<string, CardTypeDef>): TypeRelation[] {
  const def = own.get(c.type) ?? (isOwnTypeId(c.type) ? undefined : findType(c.type))
  return (def?.relations ?? []).filter(
    (r) => r.expected && (own.has(r.to) || (!isOwnTypeId(r.to) && !!findType(r.to))) && !links.some((e) => e.fromId === c.id && e.kind === r.kind && reaches(cards.get(e.toId)?.type, r, own)),
  )
}
// Whether a link goes where a type needs it: to that type, or to one of the workspace's own that is like it (D-525).
const reaches = (type: string | undefined, r: TypeRelation, own: ReadonlyMap<string, CardTypeDef>) => {
  const role = own.get(type ?? '')?.role
  return type === r.to || (!!role && !isOwnTypeId(r.to) && typeOfRole(role)?.id === r.to)
}
export const lackWords = (r: TypeRelation, own: ReadonlyMap<string, CardTypeDef>) => `needs a ${r.kind} link to ${own.has(r.to) ? a(oneLine(own.get(r.to)!.name, 30)) : aType(r.to)}`
