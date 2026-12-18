// A card's name wherever it's written (D-358): its title, or `untitled <type>` while it has none. On the card's own
// face an empty card asks its question instead (`cardPlaceholder`, faint), so it reads as something to fill in.
import type { AnyType, Card } from './cards'
import { typeDef, typeMap, typeWord } from './cardTypes'
import { OWN_LIST, rowName } from './ownTypes'

export const cardName = (c: Pick<Card, 'title' | 'type'>) => c.title || `untitled ${typeWord(c.type)}`

// Each type's question, from its definition (D-499).
export const CARD_PLACEHOLDER = typeMap((t) => t.placeholder)
export const cardPlaceholder = (type: AnyType) => CARD_PLACEHOLDER[type]

// What a card holds as text, each with where it is (its title first, '' for it; each field of its type by label; its
// notes): what the finder looks through (card-types.md §8). A list's entries (a competitor's regions) joined.
export function cardTexts(c: Card, rows: readonly { cardId: string; values: Record<string, unknown> }[] = []): [string, string][] {
  const t = typeDef(c.type)
  const raw = c as unknown as Record<string, unknown>
  const said = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').join(', ') : typeof v === 'string' || typeof v === 'number' ? String(v) : '')
  // A made type's list rows (phase 4.3): each by what a row is called, its name then its values.
  const list = t.lists.find((l) => l.key === OWN_LIST)
  const mine = list ? rows.filter((r) => r.cardId === c.id) : []
  return [
    ['', c.title],
    ...t.fields.map((f): [string, string] => [f.label.toLowerCase(), said(t.fixed ? raw[f.key] : c.values?.[f.key])]),
    ...mine.map((r): [string, string] => [list!.one.toLowerCase(), [rowName(r), ...(list!.fields ?? []).map((f) => said(r.values[f.key]))].filter(Boolean).join(' · ')]),
    ['notes', c.notes ?? ''],
  ].filter(([, text]) => text) as [string, string][]
}
