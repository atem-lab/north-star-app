// How a workspace's own type links to other types, changed (D-517, docs/specs/card-types.md §9 step 5.2): steps that name
// each link by the type it goes to, used by `create_card_type` and `update_card_type` (cardTypes.ts), and what a deleted
// type takes from the others. Pure: no Firebase.
import { ownTypeDef, type CardTypeDoc, type LinkSteps, type StoredLink } from '../model/ownTypes'
import { LINK_KINDS } from '../model/edges'
import { OWN_LINKS_MAX, OWN_TYPE_NAME_MAX } from '../model/limits'
import { kept } from '../model/words'
import { refuse } from './util'

// A type's links as stored, read as the app reads them (ownTypes.ts' linksOf: a crafted entry left out).
function storedLinks(d: CardTypeDoc): StoredLink[] {
  const def = ownTypeDef(d)
  return def.relations.map((r) => ({ to: r.to, kind: r.kind, ...(r.there !== def.plural ? { there: r.there } : {}), ...(r.expected ? { must: true } : {}) }))
}

// The type's links after the steps. `known`: the ids of every type there is, the pack's and the workspace's own. A new
// link with no kind said `relates`.
export function linksAfter(op: string, d: CardTypeDoc, steps: LinkSteps, known: ReadonlySet<string>): StoredLink[] {
  const { set = [], drop = [] } = steps ?? {}
  if (!Array.isArray(set) || !Array.isArray(drop)) refuse(op, 'set and drop are lists', 'give links as { set: [{ to, kind }], drop: [a type] }')
  const links = new Map(storedLinks(d).map((l) => [l.to, l]))
  const named = new Set<string>()
  const once = (to: unknown): string => {
    const id = String(to)
    if (named.has(id)) refuse(op, `links name ${id} twice`, 'name each type once')
    named.add(id)
    return id
  }
  for (const to of drop) {
    const id = once(to)
    if (!links.delete(id)) refuse(op, `${d.name} has no link to ${id}`, `it links to ${[...links.keys()].join(', ') || 'no type'}`)
  }
  for (const s of set) {
    const to = once(s?.to)
    if (to === d.id) refuse(op, `${d.name} can't link to itself`, 'name another type')
    if (!known.has(to)) refuse(op, `there is no card type ${to}`, `one of ${[...known].filter((id) => id !== d.id).join(', ')}`)
    if (s.kind !== undefined && !LINK_KINDS.some((k) => k.kind === s.kind)) refuse(op, `${String(s.kind)} isn't a kind of link`, `one of ${LINK_KINDS.map((k) => k.kind).join(', ')}`)
    if (s.must !== undefined && typeof s.must !== 'boolean') refuse(op, 'must is yes or no', 'give must as true or false')
    const was = links.get(to)
    const there = s.there === undefined ? was?.there : kept(s.there ?? '', OWN_TYPE_NAME_MAX)
    const must = s.must ?? was?.must
    links.set(to, { to, kind: s.kind ?? was?.kind ?? 'relates', ...(there ? { there } : {}), ...(must ? { must } : {}) })
  }
  if (links.size > OWN_LINKS_MAX) refuse(op, `a type links to at most ${OWN_LINKS_MAX} others`, 'drop one first')
  return [...links.values()]
}

// The other types that link to one being deleted, each with its links without it (none left: an empty list).
export function linksWithout(types: readonly CardTypeDoc[], gone: string): { id: string; links: StoredLink[] }[] {
  return types.flatMap((d) => {
    if (d.id === gone) return []
    const links = storedLinks(d)
    return links.some((l) => l.to === gone) ? [{ id: d.id, links: links.filter((l) => l.to !== gone) }] : []
  })
}
