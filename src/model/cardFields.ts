// Any card's field by name, for what reads cards from outside them (card-types.md §8, phase 8): a table's columns and
// rules, a deck's columns and rows, a plane's filters. Every card's own ones are named as ever (`status`, `impact`…,
// shapes.ts' FIELDS); a field of a workspace's own type by its type and key, `ct-revenue:price`, so two types' `Price`
// are two fields and one renamed keeps its places. A reference to a field or type no longer there reads as nothing,
// is said to be gone, and narrows nothing.
import type { Card } from './cards'
import { findType, inFlow, ownTypes, type CardTypeDef, type TypeField } from './cardTypes'
import { norm } from './words'
import type { CardField } from './shapes'

export type OwnRef = `ct-${string}:${string}`
const OWN_REF = /^ct-[a-z0-9-]{1,40}:[a-z0-9-]{1,128}$/
export const isOwnRef = (v: unknown): v is OwnRef => typeof v === 'string' && OWN_REF.test(v)
export const ownRef = (type: string, key: string) => `${type}:${key}` as OwnRef
const partsOf = (ref: OwnRef): [string, string] => {
  const at = ref.indexOf(':')
  return [ref.slice(0, at), ref.slice(at + 1)]
}

// What a deck's columns and rows may come from: every card's own choices, or a made type's.
export type DeckField = CardField | OwnRef

export type FieldAt = { ref: OwnRef; type: CardTypeDef; field: TypeField }
// The type and the field a reference names, while both are there.
export function fieldAt(ref: string | undefined): FieldAt | undefined {
  if (!isOwnRef(ref)) return undefined
  const [id, key] = partsOf(ref)
  const type = findType(id)
  const field = type?.fields.find((f) => f.key === key)
  return type && field ? { ref, type, field } : undefined
}

// Every field of the workspace's own types, in the flow's order, each type's together; `choices`: only those with
// values to pick from. Never one a type is given (a plan, a status): those are every card's (`impact`), so they're offered once.
export function ownFields(choices = false): FieldAt[] {
  return inFlow(ownTypes()).flatMap((type) => type.fields.filter((f) => !f.given && (!choices || (f.kind === 'choice' && !!f.options?.length))).map((field) => ({ ref: ownRef(type.id, field.key), type, field })))
}

// What a plane's filter narrows by (D-538): a choice with values to pick from, and any field of several values (its
// given values, or those its cards hold).
export function filterFields(): FieldAt[] {
  return ownFields().filter((at) => (at.field.kind === 'choice' && !!at.field.options?.length) || at.field.kind === 'choices')
}

export const GONE_FIELD = 'a field that is gone'
// What a field is called where it's used: its label (`Price`), or with its type (`Revenue · Price`) where several
// types' fields stand together.
export const fieldName = (ref: string): string => (isOwnRef(ref) ? (fieldAt(ref)?.field.label ?? GONE_FIELD) : ref)
export const fieldFullName = (ref: string): string => {
  const at = fieldAt(ref)
  return at ? `${at.type.name} · ${at.field.label}` : fieldName(ref)
}

// What a card holds in an own type's field: only a card of that type holds anything in it. Several values (D-538) read
// as their words one after another, as a table's cell or a sort takes them; `ownList` gives them apart.
export function ownValue(c: Card | undefined, ref: string): string | number | undefined {
  if (!c || !isOwnRef(ref)) return undefined
  const [id, key] = partsOf(ref)
  const v = c.type === id ? c.values?.[key] : undefined
  if (Array.isArray(v)) return v.length ? v.join(', ') : undefined
  return typeof v === 'number' || (typeof v === 'string' && v) ? v : undefined
}
// Its values one by one: several as they are, one as a list of it, none empty.
export function ownList(c: Card | undefined, ref: string): string[] {
  if (!c || !isOwnRef(ref)) return []
  const [id, key] = partsOf(ref)
  const v = c.type === id ? c.values?.[key] : undefined
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : typeof v === 'string' && v ? [v] : typeof v === 'number' ? [String(v)] : []
}

// What it sorts by: a number by its size, a choice by its place among its values, words in lower case; '' is empty.
export function ownSortKey(c: Card | undefined, ref: string): string | number {
  const v = ownValue(c, ref)
  if (v === undefined) return ''
  const at = fieldAt(ref)
  if (at?.field.kind === 'choice') {
    const i = at.field.options?.indexOf(String(v)) ?? -1
    return i < 0 ? '' : i
  }
  return typeof v === 'number' ? v : v.toLowerCase()
}

// A field as the agent names it: the reference itself, `Type: Field` (or `Type · Field`), or the label alone when one
// type has it, or one of `among` (the types the cards asked for are of). Several or none: the ones it could be.
export function findOwnField(text: string, choices = false, among: readonly string[] = []): { it: FieldAt } | { many: FieldAt[] } {
  const all = ownFields(choices)
  const exact = all.find((f) => f.ref === text)
  if (exact) return { it: exact }
  const n = norm(text)
  const full = all.filter((f) => [':', ' ·', ' ›', ' >', '.'].some((by) => norm(`${f.type.name}${by} ${f.field.label}`) === n || norm(`${f.type.name}${by}${f.field.label}`) === n))
  if (full.length === 1) return { it: full[0] }
  const label = all.filter((f) => norm(f.field.label) === n || f.field.key === text)
  const near = label.length > 1 ? label.filter((f) => among.includes(f.type.id)) : label
  return near.length === 1 ? { it: near[0] } : { many: label }
}
// Its key alone (`gain`).
export const ownKey = (ref: string): string | undefined => (isOwnRef(ref) ? partsOf(ref)[1] : undefined)
// For a refusal: the fields there are, as the agent may name them.
export const ownFieldsSaid = (choices = false): string => ownFields(choices).map((f) => `"${f.type.name}: ${f.field.label}"`).join(', ')
