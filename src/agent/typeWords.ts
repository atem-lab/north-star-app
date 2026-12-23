// A card type in the preview's words (D-517, docs/specs/card-types.md §7.2, phase 7): what a change to a workspace's own
// type does, part by part in names (`+ field Owner, − field Payback months; 5 cards are of it`), so a type with cards
// is never changed without saying how many. Pure.
import { countWords } from '../model/counts'
import { listOf, ownTypeDef, type CardTypeDoc } from '../model/ownTypes'
import { aType, typeOfRole } from '../model/cardTypes'
import { cut, plural } from '../model/words'

const q = (s: string) => `"${cut(s, 40)}"`

// The type's links in words: the others by name (`links to idea (for, every one needs it)`).
function linksSaid(doc: CardTypeDoc | undefined, nameOf: (type: string) => string): string {
  const links = doc ? ownTypeDef(doc).relations : []
  return links.length ? `links to ${links.map((r) => `${cut(nameOf(r.to), 30)} (${r.kind}${r.expected ? ', every one needs it' : ''})`).join(', ')}` : 'links to no type'
}

export function typeChangeSaid(was: CardTypeDoc, now: CardTypeDoc, cards: number, nameOf: (type: string) => string): string {
  const [a, b] = [ownTypeDef(was), ownTypeDef(now)]
  const out: string[] = []
  if (a.name !== b.name) out.push(`called ${q(b.name)}`)
  if (a.meaning !== b.meaning) out.push(b.meaning ? `means ${q(b.meaning)}` : 'no meaning')
  if (was.tone !== now.tone) out.push(`in ${now.tone}`)
  if (a.icon !== b.icon) out.push('another sign')
  const fields = (xs: typeof a.fields, ys: typeof a.fields, one: string) => {
    for (const f of ys) {
      const old = xs.find((x) => x.key === f.key)
      if (!old) out.push(`+ ${one} ${f.label}`)
      else if (old.label !== f.label) out.push(`${one} ${old.label} → ${f.label}`)
      else if (old.kind !== f.kind || JSON.stringify(old.options) !== JSON.stringify(f.options)) out.push(`${one} ${f.label} changed`)
    }
    for (const f of xs) if (!ys.some((y) => y.key === f.key)) out.push(`− ${one} ${f.label}`)
  }
  const mine = (t: typeof a) => t.fields.filter((f) => !f.given)
  fields(mine(a), mine(b), 'field')
  if (a.abilities.plan !== b.abilities.plan) out.push(b.abilities.plan ? 'rated by priority, impact and effort' : '− priority, impact and effort')
  if (a.abilities.status !== b.abilities.status) out.push(b.abilities.status ? 'tested: a status and evidence' : '− its status and evidence')
  if (a.role !== b.role) out.push(b.role ? `like ${aType(typeOfRole(b.role)!.id)}` : `no longer like ${aType(typeOfRole(a.role!)!.id)}`)
  if (a.face.rows.join() !== b.face.rows.join() && b.face.rows.length) out.push(`shows ${b.face.rows.map((k) => b.fields.find((f) => f.key === k)?.label ?? k).join(' and ')}`)
  if (a.abilities.holds !== b.abilities.holds) out.push(b.abilities.holds ? 'holds cards' : 'holds no cards')
  if (a.abilities.parts !== b.abilities.parts) out.push(b.abilities.parts ? 'has parts' : 'no parts')
  if (JSON.stringify(a.stage ?? null) !== JSON.stringify(b.stage ?? null)) out.push(b.stage ? `its stage ${b.fields.find((f) => f.key === b.stage!.key)?.label ?? b.stage.key}` : 'no stage')
  if (JSON.stringify(a.counts ?? []) !== JSON.stringify(b.counts ?? [])) out.push(b.counts?.length ? `counts ${b.counts.map((c) => countWords(c, b)).join(', ')}` : 'counts nothing')
  const [la, lb] = [listOf(was), listOf(now)]
  if (la && !lb) out.push(`no list of ${la.many}`)
  else if (lb && !la) out.push(`a list of ${lb.many}`)
  else if (la && lb) fields(la.fields, lb.fields, `${lb.one} field`)
  if (JSON.stringify(a.relations) !== JSON.stringify(b.relations)) out.push(linksSaid(now, nameOf))
  return `${out.join(', ') || 'the same'}; ${cards ? `${plural(cards, 'card')} ${cards === 1 ? 'is' : 'are'} of it` : 'no card is of it yet'}`
}
