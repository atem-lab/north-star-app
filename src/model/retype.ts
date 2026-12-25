// A card's type changed (D-499 phase 3, step 3.5; docs/specs/card-types.md §5.3): what it keeps, what it carries over
// and what goes into its notes, worked out before anything is written, so the window that asks first and the op that
// writes say the same. A field carries over to a field of the new type with the same label and a kind that holds its
// value (text and long text alike; a choice's value only if the new choice offers it); any other value becomes a
// line in its notes (`Amount: €1bn`). Evidence follows to a type that is tested; else its lines go into the notes too.
// What can't change yet is said, with what to do first. Pure: no Firebase.
import { webAddress } from './values'
import { typesInOrder, unknownType, type CardTypeDef, type TypeField } from './cardTypes'
import { OWN_LIST, ROW_NAME, rowName, type CardTypeDoc } from './ownTypes'
import { ownTypesFrom, type RawDoc } from './fromDocs'
import { LONG_TEXT_MAX } from './limits'
import { a, norm } from './words'

type CardLike = { id: string; type: string; title: string; notes?: string; values?: Record<string, unknown> } & Record<string, unknown>
export type RetypeWs = {
  // The workspace's own types as stored: the only ones a card may be given besides the pack's.
  cardTypes?: readonly CardTypeDoc[]
  cards: readonly CardLike[]
  edges: readonly { fromId: string; toId: string; kind: string }[]
  evidence: readonly { nodeId: string; text: string; stance: string; source?: string }[]
  competitorFeatures: readonly { competitorId: string }[]
  comparisons: readonly { featureId: string }[]
  // A workspace's own types' list rows (phase 4.2).
  listRows?: readonly { id: string; cardId: string; values: Record<string, unknown>; createdAt?: number }[]
}

export type Retype =
  | {
      ok: true
      from: CardTypeDef
      to: CardTypeDef
      // The new type's values by its field keys.
      values: Record<string, unknown>
      // Its notes, with what didn't carry over after them.
      notes: string | undefined
      // The labels that carried over, and those that went into the notes.
      carried: string[]
      noted: string[]
      // Its evidence: following it, gone into its notes, or none.
      evidence: { n: number; into: 'follows' | 'notes' }
      // Its list's rows (phase 4.3): written into its notes, then deleted with the change.
      rows: string[]
    }
  | { ok: false; why: string; fix: string }

// A card's value in a field: one of the six's at the card's top level, a workspace's own type's in `values`.
const fieldValue = (c: CardLike, t: CardTypeDef, f: TypeField): unknown => (t.fixed ? c[f.key] : c.values?.[f.key])

const present = (v: unknown) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)
const texts = new Set(['text', 'long', 'link'])
const said = (v: unknown): string => (Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' && 'text' in x ? String(x.text) : String(x))).join(', ') : String(v))

// The field of the new type a value goes to, if one holds it.
function landing(to: CardTypeDef, f: TypeField, v: unknown): TypeField | undefined {
  const same = to.fields.find((t) => norm(t.label) === norm(f.label))
  if (!same) return undefined
  // An address only lands where it still reads as one (D-538).
  if (same.kind === 'link') return webAddress(v) === null ? undefined : same
  if (texts.has(same.kind) && texts.has(f.kind)) return same
  if (same.kind !== f.kind) return undefined
  if (same.kind === 'choice') return same.options?.includes(String(v)) ? same : undefined
  // Several values land whole, or not at all, where the new field has its own values to pick from.
  if (same.kind === 'choices' && same.options?.length) return Array.isArray(v) && v.every((x) => same.options!.includes(String(x))) ? same : undefined
  return same
}

// A type of this workspace (the pack's, or one of its own as stored), never one only shown or another workspace's.
const typeIn = (ws: RetypeWs, id: string): CardTypeDef | undefined =>
  typesInOrder().find((t) => t.id === id) ?? ownTypesFrom((ws.cardTypes ?? []) as unknown as RawDoc[]).find((t) => t.id === id)

export function retype(ws: RetypeWs, cardId: string, toId: string): Retype {
  const card = ws.cards.find((c) => c.id === cardId)
  if (!card) return { ok: false, why: `there is no card ${cardId}`, fix: 'name a card that is there' }
  // A card whose type is gone (an `unknown type` card) may be given one: its values all go into its notes.
  const from = typeIn(ws, card.type) ?? unknownType(card.type)
  const to = typeIn(ws, toId)
  if (!to) return { ok: false, why: `${toId} isn't a card type here`, fix: "use one of the six, or one of the workspace's own (ct-…)" }
  if (from.id === to.id) return { ok: false, why: `${card.title || 'it'} is already a ${to.name}`, fix: 'pick another type' }
  // One that holds cards becomes another that does, its members and frame with it (a package made a release);
  // between holding and not, the cards held would have nowhere to go, or the frame nothing to stand round.
  if (from.abilities.holds && !to.abilities.holds) return { ok: false, why: `${a(from.name)} holds cards and ${a(to.name)} can't`, fix: 'pick a type that holds cards' }
  if (to.abilities.holds && !from.abilities.holds) return { ok: false, why: `${a(to.name)} is drawn round cards`, fix: `draw ${a(to.name)} round them with the +, or select them and group them as one` }
  if (ws.cards.some((c) => (c.memberIds as string[] | undefined)?.includes(card.id))) return { ok: false, why: 'it is in a package', fix: 'take it out of its package first' }
  if (ws.edges.some((e) => e.kind === 'part-of' && (e.fromId === card.id || e.toId === card.id))) return { ok: false, why: 'it has parts, or is a part of another card', fix: 'take the parts apart first' }
  const items = ws.competitorFeatures.filter((f) => f.competitorId === card.id).length
  // To a type that lists features too (a competitor and one like it, D-525) they stay with the card.
  if (items && !to.lists.some((l) => l.matches)) return { ok: false, why: `it has ${items} feature${items === 1 ? '' : 's'} listed`, fix: 'delete its features first, or keep it a competitor' }
  const matched = ws.comparisons.filter((m) => m.featureId === card.id).length
  if (matched) return { ok: false, why: `it is matched to ${matched} competitor feature${matched === 1 ? '' : 's'}`, fix: 'unmatch them first' }

  const values: Record<string, unknown> = {}
  const carried: string[] = []
  const noted: string[] = []
  const lines: string[] = []
  for (const f of from.fields) {
    const v = fieldValue(card, from, f)
    if (!present(v)) continue
    const at = landing(to, f, v)
    if (at) {
      values[at.key] = v
      carried.push(f.label)
    } else {
      noted.push(f.label)
      lines.push(`${f.label}: ${said(v)}`)
    }
  }
  // A card whose type is gone: what it held, by its keys (no field of its type is there to name them).
  if (!typeIn(ws, card.type))
    for (const [k, v] of Object.entries(card.values ?? {}))
      if (present(v)) {
        noted.push(k)
        lines.push(`${k}: ${said(v)}`)
      }
  // A list kept on the card itself (a feature's must-haves) goes into the notes unless the new type keeps it too.
  for (const l of from.lists) {
    const v = card[l.key]
    if (!present(v) || to.lists.some((x) => x.key === l.key)) continue
    noted.push(l.label)
    lines.push(`${l.label}: ${said(v)}`)
  }
  // A list's rows (phase 4.3): a line each under the list's name, its fields after its name, then gone with the change.
  const rows = (ws.listRows ?? []).filter((x) => x.cardId === card.id).sort((x, y) => (x.createdAt ?? 0) - (y.createdAt ?? 0))
  const list = from.lists.find((l) => l.key === OWN_LIST)
  if (rows.length) {
    const label = list?.many ?? 'rows'
    noted.push(label.toLowerCase())
    lines.push(`${label}:`)
    for (const x of rows) {
      // No list to read (its type is gone): what it held, by its keys, as the card's own values above.
      const fields = list ? (list.fields ?? []) : Object.keys(x.values).filter((k) => k !== ROW_NAME).map((k) => ({ key: k, label: k }))
      const more = fields.filter((f) => present(x.values[f.key])).map((f) => `${f.label}: ${said(x.values[f.key])}`)
      lines.push(`- ${rowName(x)}${more.length ? ` (${more.join(', ')})` : ''}`)
    }
  }
  const ev = ws.evidence.filter((e) => e.nodeId === card.id)
  const follows = to.abilities.status
  if (ev.length && !follows) for (const e of ev) lines.push(`${e.stance === 'contradicts' ? 'Against' : 'For'}: ${e.text}${e.source ? ` (${e.source})` : ''}`)
  const notes = [card.notes?.trim(), lines.join('\n')].filter(Boolean).join('\n\n') || undefined
  // Written whole or not at all: a note the rules would refuse is said before anything is written.
  if (notes && notes.length > LONG_TEXT_MAX)
    return { ok: false, why: `its notes, with what doesn't carry over, would pass ${LONG_TEXT_MAX} characters`, fix: 'shorten its notes first, or give it a type that keeps more of its fields' }
  return { ok: true, from, to, values, notes, carried, noted, evidence: { n: ev.length, into: follows ? 'follows' : 'notes' }, rows: rows.map((x) => x.id) }
}
