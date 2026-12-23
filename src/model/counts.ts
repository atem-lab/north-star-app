// What a card counts (D-536, docs/specs/card-abilities.md step 3): a type says up to three numbers its cards' faces work
// out, each a closed sentence picked from menus, never a formula: how many, the sum of a number or money field, or how
// many are done of all, over the cards linked to it (by a kind, of a type), those it holds, its parts, or its list's
// rows; optionally only those not done yet. Worked out when read, never stored, so every view says the same and undo
// follows. Each number keeps the cards behind it, so a press on it lists them. Pure: no Firebase.
import { typeDef, type CardTypeDef } from './cardTypes'
import { LINK_KINDS, type Edge, type KnownKind } from './edges'
import type { Card } from './cards'
import type { ListRow } from './ownTypes'
import { meaningOf } from './stage'
import { valueText } from './values'
import { kept } from './words'
import { COUNT_WORDS_MAX, ID_MAX, OWN_COUNTS_MAX } from './limits'

// What it works out: how many, a field's sum, or how many are done of all.
export const COUNT_WHAT = ['count', 'sum', 'done'] as const
export type CountWhat = (typeof COUNT_WHAT)[number]
// Over what: the cards linked to it, those it holds, its parts, its list's rows.
export const COUNT_OVER = ['linked', 'members', 'parts', 'rows'] as const
export type CountOver = (typeof COUNT_OVER)[number]

// As stored on a type (`cardTypes/{id}.counts`) and read: `kind` the link's (none: any), `of` the type counted (none:
// any), `field` what a sum adds up (a number or money field of `of`, or of the list's rows), `open` only those not done
// or stopped yet (by their stage's meaning), `words` what is said after the number (none: made from the rest).
export type CountSpec = { what: CountWhat; over: CountOver; kind?: KnownKind; of?: string; field?: string; open?: boolean; words?: string }

const FIELD_KEY = /^[a-z0-9-]+$/
const oneOf = <T extends string>(v: unknown, list: readonly T[]): T | undefined => ((list as readonly unknown[]).includes(v) ? (v as T) : undefined)

// A type's counts as read: each one whole (a sum names its field, done is never over rows), at most OWN_COUNTS_MAX; a
// crafted entry left out.
export function countsOf(stored: unknown): CountSpec[] {
  if (!Array.isArray(stored)) return []
  return stored
    .flatMap((x): CountSpec[] => {
      if (!x || typeof x !== 'object') return []
      const d = x as Record<string, unknown>
      const what = oneOf(d.what, COUNT_WHAT)
      const over = oneOf(d.over, COUNT_OVER)
      if (!what || !over || (what === 'done' && over === 'rows')) return []
      const field = typeof d.field === 'string' && FIELD_KEY.test(d.field) && d.field.length <= ID_MAX ? d.field : undefined
      if (what === 'sum' && !field) return []
      const kind = over === 'linked' ? oneOf(d.kind, LINK_KINDS.map((k) => k.kind)) : undefined
      const of = over !== 'rows' && typeof d.of === 'string' && d.of && d.of.length <= ID_MAX ? d.of : undefined
      const words = kept(d.words, COUNT_WORDS_MAX)
      return [{ what, over, ...(kind ? { kind } : {}), ...(of ? { of } : {}), ...(what === 'sum' ? { field } : {}), ...(d.open === true && over !== 'rows' ? { open: true } : {}), ...(words ? { words } : {}) }]
    })
    .slice(0, OWN_COUNTS_MAX)
}

// What the cards it counts are called, many: their type's plural, else `cards`.
const many = (of: string | undefined) => (of ? typeDef(of as Card['type']).plural.toLowerCase() : 'cards')

// What is said after the number when none is given: `requests`, `open deals`, `worth`, `done`, `parts`.
export function countWords(c: CountSpec, def?: Pick<CardTypeDef, 'lists'>): string {
  if (c.words) return c.words
  if (c.what === 'done') return 'done'
  if (c.what === 'sum') return fieldOf(c, def)?.label.toLowerCase() ?? 'in all'
  const noun = c.over === 'rows' ? (def?.lists.find((l) => !l.matches)?.many.toLowerCase() ?? 'rows') : c.over === 'parts' ? 'parts' : c.over === 'members' && !c.of ? 'inside' : many(c.of)
  return c.open ? `open ${noun}` : noun
}

// The field a sum adds up: of the type counted, or of the counting type's list.
function fieldOf(c: CountSpec, def?: Pick<CardTypeDef, 'lists'>) {
  if (!c.field) return undefined
  const fields = c.over === 'rows' ? (def?.lists.find((l) => !l.matches)?.fields ?? []) : c.of ? typeDef(c.of as Card['type']).fields : []
  return fields.find((f) => f.key === c.field && (f.kind === 'number' || f.kind === 'money'))
}

// What a count reads besides the card: every card by id, each card's links, each card's list rows.
export type CountWorld = { cards: ReadonlyMap<string, Card>; links: ReadonlyMap<string, readonly Edge[]>; rows: ReadonlyMap<string, readonly ListRow[]> }

export function countWorld(cards: readonly Card[], edges: readonly Edge[], rows: readonly ListRow[] = []): CountWorld {
  const links = new Map<string, Edge[]>()
  for (const e of edges) for (const id of [e.fromId, e.toId]) links.set(id, [...(links.get(id) ?? []), e])
  const byCard = new Map<string, ListRow[]>()
  for (const r of rows) byCard.set(r.cardId, [...(byCard.get(r.cardId) ?? []), r])
  return { cards: new Map(cards.map((c) => [c.id, c])), links, rows: byCard }
}

// A count worked out for a card: its number as said (`14`, `€60K`, `3/5`), its words, and the cards (or rows) behind it.
export type Counted = { value: string; words: string; n: number; cards: readonly Card[]; rows: readonly ListRow[]; spec: CountSpec }

// A card's value in a field: a workspace's own type's in `values`, the six's on the card.
const fieldValue = (c: Card, key: string) => (c.values?.[key] ?? (c as unknown as Record<string, unknown>)[key]) as unknown
const stageMeaning = (c: Card) => {
  const stage = typeDef(c.type).stage
  return stage ? meaningOf(stage, stage.key === 'validation' ? c.validation : fieldValue(c, stage.key)) : undefined
}

export function countFor(card: Card, c: CountSpec, world: CountWorld, def: Pick<CardTypeDef, 'lists'> = typeDef(card.type)): Counted {
  const words = countWords(c, def)
  if (c.over === 'rows') {
    const rows = world.rows.get(card.id) ?? []
    if (c.what === 'count') return { value: String(rows.length), words, n: rows.length, cards: [], rows, spec: c }
    const f = fieldOf(c, def)
    const sum = rows.reduce((t, r) => t + (typeof r.values[c.field!] === 'number' ? (r.values[c.field!] as number) : 0), 0)
    return { value: valueText(f?.kind ?? 'number', sum), words, n: sum, cards: [], rows, spec: c }
  }
  const ids = new Set<string>()
  if (c.over === 'linked')
    for (const e of world.links.get(card.id) ?? []) {
      if (c.kind && e.kind !== c.kind) continue
      ids.add(e.fromId === card.id ? e.toId : e.fromId)
    }
  if (c.over === 'members') for (const id of card.memberIds ?? []) ids.add(id)
  if (c.over === 'parts') for (const e of world.links.get(card.id) ?? []) if (e.kind === 'part-of' && e.toId === card.id) ids.add(e.fromId)
  ids.delete(card.id)
  let cards = [...ids].flatMap((id) => world.cards.get(id) ?? []).filter((k) => !c.of || k.type === c.of)
  if (c.open) cards = cards.filter((k) => !['done', 'stopped'].includes(stageMeaning(k) ?? ''))
  if (c.what === 'count') return { value: String(cards.length), words, n: cards.length, cards, rows: [], spec: c }
  if (c.what === 'done') {
    // Only cards that have a stage can be done: one of a type with none is left out, not counted as never done.
    const all = cards.filter((k) => typeDef(k.type).stage && stageMeaning(k) !== 'stopped')
    const done = all.filter((k) => stageMeaning(k) === 'done')
    return { value: `${done.length}/${all.length}`, words, n: done.length, cards: all, rows: [], spec: c }
  }
  const f = fieldOf(c, def)
  const sum = cards.reduce((t, k) => {
    const v = fieldValue(k, c.field!)
    return t + (typeof v === 'number' ? v : 0)
  }, 0)
  return { value: valueText(f?.kind ?? 'number', sum), words, n: sum, cards, rows: [], spec: c }
}

// Said in words for a sentence (the agent, a tip): `14 requests`, `€60K worth`, `3/5 done`.
export const countSaid = (k: Counted) => `${k.value} ${k.words}`

// Why a count doesn't hold against the types there are (D-536), or nothing when it does: the type it counts gone, a
// sum's field gone or no longer a number or money, members on a type that holds none, rows with no list. `self` is the
// counting type as it is now; `types` every type there, by id.
type Holding = Pick<CardTypeDef, 'name' | 'lists' | 'abilities'>
export function countFault(c: CountSpec, self: Holding, types: ReadonlyMap<string, Pick<CardTypeDef, 'name' | 'fields'>>): string | undefined {
  if (c.of && !types.has(c.of)) return `${c.of} isn't a card type here`
  if (c.over === 'members' && !self.abilities.holds) return `${self.name} holds no cards`
  const list = self.lists.find((l) => !l.matches)
  if (c.over === 'rows' && !list) return `${self.name} has no list inside`
  if (c.what === 'sum') {
    const among = c.over === 'rows' ? (list?.fields ?? []) : c.of ? (types.get(c.of)?.fields ?? []) : []
    const f = among.find((x) => x.key === c.field)
    if (!f || (f.kind !== 'number' && f.kind !== 'money')) return `${c.field} isn't a number or money field of ${c.over === 'rows' ? 'its list' : (types.get(c.of ?? '')?.name ?? 'the cards counted')}`
  }
  return undefined
}
