// What a focused plane shows (D-233; the old board's SHOW / FOR / TAG / REGION / LINKS filters, D-053, D-056, D-108,
// D-145, D-146): kept only while its focus is open (D-308), in this tab; leaving it or a reload starts it over. SHOW hides card types; FOR keeps the chosen customers and what's
// tagged for them; TAG keeps cards with one of the tags; REGION narrows competitors only (a place counts inside the
// bigger ones), and a choice of a workspace's own type (D-499 phase 8) narrows that type's cards the same way; several values (D-538) the same, a card with any of the picked staying; LINKS hides kinds of link, `for`, `relates` and `competes` hidden to start with (D-128, D-135), a hidden
// kind still showing on the hovered or selected card.
import type { AnyType, Card } from './cards'
import { FOR, type Edge, type LinkGroup } from './edges'
import { inRegions } from './regions'
import { findType, hasRole } from './cardTypes'
import { fieldAt, filterFields, ownList, type FieldAt, type OwnRef } from './cardFields'

export type Filter = { hide: AnyType[]; for: string[]; tags: string[]; regions: string[]; links: LinkGroup[]; choices: Partial<Record<OwnRef, string[]>> }
// Links hidden to start with (D-128, D-135).
export const START: Filter = { hide: [], for: [], tags: [], regions: [], links: ['competes', 'plain', 'for'], choices: {} }

// The choices picked, each on a field still there: one whose field is gone narrows nothing.
const picked = (f: Filter) => (Object.entries(f.choices) as [OwnRef, string[]][]).filter(([ref, values]) => values.length && fieldAt(ref))

// What a plane's cards hold in the choices of the workspace's own types, for a column each: the values in use, each
// with how many cards have it; given values in the type's order, those typed freely (several values with none given,
// D-538) most held first. A field no card there has set has no column.
export function choicesOn(cards: readonly Card[]): { at: FieldAt; values: { value: string; count: number }[] }[] {
  return filterFields().flatMap((at) => {
    const count = new Map<string, number>()
    for (const c of cards) for (const v of new Set(ownList(c, at.ref))) count.set(v, (count.get(v) ?? 0) + 1)
    const order = at.field.options?.length ? at.field.options.filter((o) => count.has(o)) : [...count.keys()].sort((a, b) => count.get(b)! - count.get(a)! || a.localeCompare(b))
    const values = order.map((value) => ({ value, count: count.get(value)! }))
    return values.length ? [{ at, values }] : []
  })
}

// How many filters narrow what's shown (the dock's count): links count once they differ from the start.
export function narrowing(f: Filter) {
  const links = f.links.length !== START.links.length || f.links.some((l) => !START.links.includes(l))
  return (f.hide.length ? 1 : 0) + (f.for.length ? 1 : 0) + (f.tags.length ? 1 : 0) + (f.regions.length ? 1 : 0) + (links ? 1 : 0) + picked(f).length
}

// The cards the filter keeps.
export function keep(cards: Card[], edges: Edge[], f: Filter): Set<string> {
  const forOf = new Map<string, Set<string>>()
  for (const e of edges) if (e.kind === FOR) forOf.set(e.fromId, new Set([...(forOf.get(e.fromId) ?? []), e.toId]))
  const choices = picked(f).map(([ref, values]) => ({ ref, values, type: fieldAt(ref)!.type.id, places: fieldAt(ref)!.field.places === true }))
  const out = new Set<string>()
  for (const c of cards) {
    if (f.hide.includes(c.type)) continue
    if (f.for.length && !(hasRole(c.type, 'who') ? f.for.includes(c.id) : [...(forOf.get(c.id) ?? [])].some((id) => f.for.includes(id)))) continue
    if (f.tags.length && !(c.tags ?? []).some((t) => f.tags.includes(t))) continue
    if (f.regions.length && findType(c.type)?.fields.some((x) => x.key === 'regions') && !inRegions(c.regions, f.regions)) continue
    // A card stays when one of its values is picked: a choice's one, or any of several; read as places, one inside a
    // picked one too (D-538 phase 4).
    if (choices.some((x) => x.type === c.type && !(x.places ? inRegions(ownList(c, x.ref), x.values) : ownList(c, x.ref).some((v) => x.values.includes(v))))) continue
    out.add(c.id)
  }
  return out
}
