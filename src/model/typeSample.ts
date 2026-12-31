// A card type shown before any card is of it: a card of it on made-up values, and its fields' kinds in words. The card
// types window's live card and the agent's preview of a type it makes or changes (docs/specs/card-types.md §6, §7.2).
import type { CardTypeDef, TypeField } from './cardTypes'
import type { Card } from './cards'
import { isSixId } from './packs/founder'

export const FIELD_KIND_SAID: Record<TypeField['kind'], string> = {
  text: 'text',
  long: 'long text',
  number: 'a number',
  money: 'money',
  choice: 'one of a few',
  choices: 'several values',
  scale: 'a scale',
  date: 'a date',
  link: 'a link',
  check: 'yes or no',
  person: 'a person',
}

// A date field's example (D-536): a day as a date is kept.
const SAMPLE_DATE = '2027-03-15'
// An address field's (D-538).
const SAMPLE_LINK = 'https://example.com'
// A planned type's, as a card reads them from its values.
const PLANNED = { priority: 'P1', impact: 'high', effort: 'S' } as const

export function sampleCard(t: CardTypeDef): Card {
  const values = Object.fromEntries(t.fields.map((f) => [f.key, f.kind === 'choices' ? (f.options?.slice(0, 2) ?? ['example']) : f.kind === 'link' ? SAMPLE_LINK : (f.options?.[0] ?? (f.kind === 'number' ? 12 : f.kind === 'money' ? 1200 : f.kind === 'date' ? SAMPLE_DATE : 'example'))])) as Card['values']
  return { id: `sample-${t.id}`, type: t.id as Card['type'], pieceId: 'p', title: t.placeholder || `A ${t.name.toLowerCase()}`, x: 0, y: 0, ...(isSixId(t.id) ? {} : { values, ...(t.abilities.plan ? PLANNED : {}), ...(t.abilities.status ? { validation: 'testing' as const } : {}) }) }
}
