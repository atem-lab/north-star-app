// What the entity ops (S4+) share: looking things up in the snapshot (refusing, with a fix, what isn't there), the undo
// labels' words, and turning a card's fields into its doc's.
import { CARD_COLLECTION, titleField, type AnyType, type Card } from '../model/cards'
import { DELETE, OpsRefused, type Coll, type OpCtx, type Write } from './types'
import { PIECE_NAME_MAX } from '../model/limits'

export function refuse(op: string, message: string, fix: string): never {
  throw new OpsRefused([{ op, message, fix }])
}

import { a } from '../model/words'
import { findType, hasField, typeDef, typeWord } from '../model/cardTypes'
export { a }
// For undo's labels: `an idea`, `a feature`, a workspace's own type by its word (`a Partner`), never its id.
export const one = (type: AnyType) => a(typeWord(type))
export const plural = (n: number) => (n === 1 ? 'a card' : `${n} cards`)

export const cardColl = (type: AnyType) => CARD_COLLECTION[type] as Coll

export function cardIn(ctx: OpCtx, op: string, id: unknown): Card {
  const c = typeof id === 'string' ? ctx.ws.cards.find((x) => x.id === id) : undefined
  if (!c) refuse(op, `there is no card ${String(id)}`, 'use the id of an existing card (search for it), or a $handle made earlier in the batch')
  return c
}

export function find<T extends { id: string }>(list: T[], op: string, id: unknown, what: string): T {
  const x = typeof id === 'string' ? list.find((y) => y.id === id) : undefined
  if (!x) refuse(op, `there is no ${what} ${String(id)}`, `use the id of an existing ${what}`)
  return x
}

// A card's fields as its doc holds them: `notes` is a competitor's `notes`, any other card's `body`. In a patch an
// `undefined` or `null` takes the field away; in a new doc it's left out.
// The fields each type of card takes (src/model/clean.ts' cleanCard, firestore.rules' lists). A field another type
// takes is refused here with the right one named, before validate turns it into a rules-shaped refusal (mini, build-06:
// an idea given `status`, told only that "hypothesis" isn't a feature status, then refused for having status at all).
// Read from the type (D-499): every card's tags and notes; a validation where the rules take one (a type tested with
// evidence, or one with plan fields); its own fields; its scored list (a feature's criteria); what it holds.
const ownFields = (type: AnyType): string[] => {
  const t = typeDef(type)
  return [
    'tags',
    'notes',
    ...(t.abilities.status || t.abilities.plan ? ['validation'] : []),
    ...t.fields.map((f) => f.key).filter((k) => k !== 'validation'),
    ...t.lists.filter((l) => l.scored).map((l) => l.key),
    ...(t.abilities.holds ? ['memberIds'] : []),
  ]
}
export function checkCardFields(op: string, type: AnyType, fields: Record<string, unknown> | undefined) {
  if (!findType(type)) return
  const own = ownFields(type)
  const wrong = Object.keys(fields ?? {}).filter((k) => k !== 'title' && k !== 'name' && !own.includes(k))
  if (!wrong.length) return
  const a = /^[aeiou]/.test(type) ? 'an' : 'a'
  const hint = wrong.includes('status') && own.includes('validation') && !hasField(type, 'status') ? `; how far ${a} ${type} is tested is validation (hypothesis, testing, validated, invalidated)` : ''
  refuse(op, `${a} ${type} has no ${wrong.join(', ')}${hint}`, `${a} ${type}'s fields: ${own.join(', ')}`)
}

export function cardData(type: AnyType, fields: Record<string, unknown> | undefined, patch: boolean): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(fields ?? {})) {
    if (k === 'title' || k === 'name') continue
    const key = k === 'notes' ? typeDef(type).notesKey : k
    if (v === undefined || v === null) {
      if (patch) out[key] = DELETE
    } else out[key] = v
  }
  return out
}

export { titleField }

// Writes, each doc once (a doc deleted twice would be refused: it isn't there the second time).
export function once(writes: Write[]): Write[] {
  const seen = new Set<string>()
  return writes.filter((w) => {
    const k = `${w.coll}/${w.id}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

export const handleOf = (args: { handle?: string }, fallback = '$new') => args.handle ?? fallback

// A piece's new name as an op was given it (D-399: a table's and a matrix's update each checked it): not said or blank
// leaves the name as it is; anything but text is refused.
export function pieceName(op: string, name: unknown): string | undefined {
  if (name === undefined) return undefined
  if (typeof name !== 'string') refuse(op, 'name is text', 'give the name as a string')
  return name.trim().slice(0, PIECE_NAME_MAX) || undefined
}
