// What a card of a workspace's own type is written with (D-502, docs/specs/card-types.md §5.2): its fields in `values`,
// named by label or key and read through its type, its notes, tags and members. Apart from ops/cardTypes.ts, which makes
// and changes the types: every card write needs this, only the card types window and the agent need that. Pure.
import { findType, type CardTypeDef, type TypeField } from '../model/cardTypes'
import { isOwnTypeId, readNumber } from '../model/ownTypes'
import { CURRENCIES, readDate, webAddress } from '../model/values'
import { CHOICE_MAX, CHOICES_MAX, CRITERION_MAX, LONG_TEXT_MAX, PACKAGE_MEMBERS_MAX, TAG_MAX, TAGS_MAX, TITLE_MAX } from '../model/limits'
import { kept, norm } from '../model/words'
import type { AnyType } from '../model/cards'
import { DELETE, isDelete, type Delete } from './types'
import { refuse } from './util'

// A currency's sign or code typed beside an amount.
// A code may touch the number (`1200EUR`), never another letter (`EURO`).
const MONEY_SIGNS = new RegExp(`[€$£₺¥]|(?<![A-Za-z])(?:${CURRENCIES.join('|')})(?![A-Za-z])`, 'gi')

// A workspace's own type's fields as given (by label or key) read into `values.<key>` changes: a value as its field
// holds it, or DELETE for one cleared ('' or null). A field the type hasn't, a label two fields share, a number that
// isn't one, a value a choice hasn't or an address that isn't one, refused with why. Several values (D-538) come as a
// list or as words between commas, the whole list each time.
export function ownValues(op: string, def: Pick<CardTypeDef, 'name' | 'fields'>, given: Record<string, unknown>): Record<string, string | number | string[] | Delete> {
  const byKey = new Map(def.fields.map((x) => [x.key, x]))
  const byLabel = new Map<string, TypeField | null>()
  for (const x of def.fields) byLabel.set(norm(x.label), byLabel.has(norm(x.label)) ? null : x)
  const out: Record<string, string | number | string[] | Delete> = {}
  for (const [k, v] of Object.entries(given)) {
    const field = byKey.get(k) ?? byLabel.get(norm(k))
    if (field === null) refuse(op, `${def.name} has two fields called "${k}"`, `name it by its key: ${def.fields.filter((x) => norm(x.label) === norm(k)).map((x) => x.key).join(' or ')}`)
    if (!field) refuse(op, `${def.name} has no field "${k}"`, def.fields.length ? `its fields: ${def.fields.map((x) => x.label).join(', ')}; anything else goes in notes` : 'it has no fields: put it in notes')
    if (v === null || v === undefined || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length)) {
      out[field.key] = DELETE
      continue
    }
    if (field.kind === 'choices') {
      out[field.key] = severalOf(op, def.name, field, v)
      continue
    }
    if (field.kind === 'link') {
      const href = webAddress(v)
      if (href === null) refuse(op, `"${String(v)}" isn't a web address for ${field.label}`, 'an address as acme.com or https://acme.com/pricing; leave it empty to clear it')
      out[field.key] = href
      continue
    }
    if (field.kind === 'date') {
      const d = readDate(v)
      if (d === null) refuse(op, `"${String(v)}" isn't a date for ${field.label}`, 'a day as 2027-03-15 or 15.3.2027; leave it empty to clear it')
      out[field.key] = d
      continue
    }
    if (field.kind === 'number' || field.kind === 'money') {
      // Money as typed with its sign or code (`€1200`, `1200 EUR`): the number alone.
      const n = readNumber(field.kind === 'money' && typeof v === 'string' ? v.replace(MONEY_SIGNS, '').trim() : v)
      if (n === null) refuse(op, `"${String(v)}" isn't a number for ${field.label}`, 'one number, as 1200 or 1,5 (1,000 or 1.500 could be either: write 1000 or 1.0); leave it empty to clear it; words go in a text field or the notes')
      out[field.key] = n
    } else if (field.kind === 'choice') {
      const pick = field.options?.find((o) => norm(o) === norm(String(v)))
      if (!pick) refuse(op, `"${String(v)}" isn't one of ${def.name}'s ${field.label}`, `one of: ${(field.options ?? []).join(', ')}`)
      out[field.key] = pick
    } else out[field.key] = String(v).slice(0, field.kind === 'long' ? LONG_TEXT_MAX : TITLE_MAX)
  }
  return out
}

// Several values as given: a list, or words between commas; each once (as typed, `norm`), at most CHOICES_MAX. With given
// values each must be one of them, spelt as the type spells it; else each is a word of its own within CHOICE_MAX.
function severalOf(op: string, typeName: string, field: TypeField, v: unknown): string[] {
  const words = (Array.isArray(v) ? v.map(String) : String(v).split(',')).map((w) => w.trim()).filter(Boolean)
  const out: string[] = []
  for (const w of words) {
    const word = field.options?.length ? field.options.find((o) => norm(o) === norm(w)) : kept(w, CHOICE_MAX)
    if (!word) refuse(op, `"${w}" isn't one of ${typeName}'s ${field.label}`, `any of: ${(field.options ?? []).join(', ')}`)
    if (!out.some((x) => norm(x) === norm(word))) out.push(word)
  }
  if (out.length > CHOICES_MAX) refuse(op, `${field.label} holds at most ${CHOICES_MAX} values`, 'keep the ones that matter')
  return out
}

// The type of a card of a workspace's own type, or a refusal.
function ownDef(op: string, type: AnyType): CardTypeDef {
  const def = isOwnTypeId(type) ? findType(type) : undefined
  if (!def) refuse(op, `${String(type)} isn't a card type here`, 'make it first with create_card_type, or use a type the workspace has')
  return def
}

// What's given for a card beside its title: notes, tags, and the type's fields (named in `fields` or `values`).
function givenOf(fields: Record<string, unknown> | undefined, values: Record<string, unknown> | undefined) {
  const f = fields ?? {}
  const other = Object.keys(f).filter((k) => !['notes', 'tags', 'title', 'name', 'memberIds', 'criteria'].includes(k))
  return { f, values: { ...Object.fromEntries(other.map((k) => [k, f[k]])), ...(values ?? {}) } }
}
// What a card of a type that holds cards holds (phase 4): ids, at most PACKAGE_MEMBERS_MAX, each once; null or [] lets
// go of them all. A type that holds none refuses it.
function membersOf(op: string, def: CardTypeDef, f: Record<string, unknown>, patch: boolean): Record<string, unknown> {
  if (!('memberIds' in f)) return {}
  if (!def.abilities.holds) refuse(op, `a ${def.name} holds no cards`, `switch on "holds cards" for ${def.name} first (update_card_type holds: true)`)
  const ids = f.memberIds == null ? [] : Array.isArray(f.memberIds) ? [...new Set(f.memberIds.map(String))] : refuse(op, 'memberIds is a list of card ids', 'give the ids of the cards it holds')
  if (ids.length > PACKAGE_MEMBERS_MAX) refuse(op, `a ${def.name} holds at most ${PACKAGE_MEMBERS_MAX} cards`, 'hold fewer')
  return ids.length ? { memberIds: ids } : patch ? { memberIds: DELETE } : {}
}

// What a judged type's card is judged on (D-538, a feature's must-haves, D-133): each with an id (a–z 0–9, at most 16, the
// cells' scores name it) and its words, at most 8; null or [] none. A type not judged refuses it.
const CRITERION_ID = /^[a-z0-9]{1,16}$/
function criteriaOf(op: string, def: CardTypeDef, f: Record<string, unknown>, patch: boolean): Record<string, unknown> {
  if (!('criteria' in f)) return {}
  if (!def.lists.some((l) => l.scored)) refuse(op, `a ${def.name} isn't judged on must-haves`, `switch it on for ${def.name} first (update_card_type judged: true)`)
  const given = f.criteria == null ? [] : Array.isArray(f.criteria) ? f.criteria : refuse(op, 'criteria is a list of { id, text }', 'give what it is judged on as a list')
  if (given.length > 8) refuse(op, `a ${def.name} is judged on at most 8 must-haves`, 'keep the ones that matter')
  const out = given.map((c) => {
    const id = String((c as { id?: unknown })?.id ?? '')
    const text = kept((c as { text?: unknown })?.text, CRITERION_MAX)
    if (!CRITERION_ID.test(id)) refuse(op, `"${id}" isn't a must-have's id`, 'a–z and 0–9, at most 16; keep the ids it has, so their scores stay')
    if (!text) refuse(op, `must-have ${id} needs words`, 'say what it is judged on')
    return { id, text }
  })
  if (new Set(out.map((c) => c.id)).size !== out.length) refuse(op, 'a must-have id is given twice', 'give each its own id')
  return out.length ? { criteria: out } : patch ? { criteria: DELETE } : {}
}

const notesTags = (f: Record<string, unknown>) => ({
  ...(typeof f.notes === 'string' && f.notes.trim() ? { body: f.notes.slice(0, LONG_TEXT_MAX) } : {}),
  ...(Array.isArray(f.tags) ? { tags: f.tags.map((t) => kept(t, TAG_MAX)).filter(Boolean).slice(0, TAGS_MAX) } : {}),
})

// A new card of a workspace's own type: its type, notes, tags and its fields in `values`, each field named by its
// label or its key.
export function ownCardSet(op: string, type: AnyType, fields: Record<string, unknown> | undefined, values: Record<string, unknown> | undefined): Record<string, unknown> {
  const def = ownDef(op, type)
  const g = givenOf(fields, values)
  const kept_ = Object.fromEntries(Object.entries(ownValues(op, def, g.values)).filter(([, v]) => !isDelete(v)))
  return { type, ...notesTags(g.f), ...membersOf(op, def, g.f, false), ...criteriaOf(op, def, g.f, false), ...(Object.keys(kept_).length ? { values: kept_ } : {}) }
}

// A change to a card of a workspace's own type: its notes and tags, each field by its own path (`values.<key>`, DELETE
// for one cleared), as the six's are, so two people changing two fields of one card both keep theirs.
export function ownCardPatch(op: string, type: AnyType, fields: Record<string, unknown> | undefined, values: Record<string, unknown> | undefined): Record<string, unknown> {
  const def = ownDef(op, type)
  const g = givenOf(fields, values)
  return { ...notesTags(g.f), ...membersOf(op, def, g.f, true), ...criteriaOf(op, def, g.f, true), ...Object.fromEntries(Object.entries(ownValues(op, def, g.values)).map(([k, v]) => [`values.${k}`, v])) }
}
