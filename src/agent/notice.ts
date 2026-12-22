// What the agent notices by itself (D-535, docs/specs/agent-live.md §4): read from the workspace by plain code, no model
// and no key, so it costs nothing and is never a guess. Each says what it saw, on which cards, and what to ask next.
// `objection`: a card says it's settled while what backs it doesn't. Pure: tests/unit/notice.test.ts.
import { hasField, hasRole } from '../model/cardTypes'
import { cardName } from '../model/cardName'
import type { Card } from '../model/cards'
import { doneCols, isFinished, overdue } from '../model/tasks'
import { cut, plural } from '../model/words'
import type { WorkspaceCtx } from '../data/wsStore'

type Ws = Pick<WorkspaceCtx, 'cards' | 'evidence' | 'tasks' | 'pieces' | 'edges'>
export type Notice = { id: string; says: string; cards: string[]; ask: string; objection?: boolean }

const NAMED = 44
const q = (c: Card) => `“${cut(cardName(c), NAMED)}”`
export const NOTICES_MAX = 4
// Two or more of the same kind are one line.
const few = <T,>(list: T[], one: (x: T) => Notice, many: (all: T[]) => Notice): Notice[] => (!list.length ? [] : list.length === 1 ? [one(list[0])] : [many(list)])

export function noticed(ws: Ws): Notice[] {
  const backing = new Map<string, { yes: number; no: number }>()
  for (const e of ws.evidence) {
    const t = backing.get(e.nodeId) ?? { yes: 0, no: 0 }
    t[e.stance === 'supports' ? 'yes' : 'no']++
    backing.set(e.nodeId, t)
  }
  const of = (c: Card) => backing.get(c.id) ?? { yes: 0, no: 0 }
  const named = ws.cards.filter((c) => c.title.trim() && hasField(c.type, 'validation'))
  const out: Notice[] = []

  const bold = named.filter((c) => c.validation === 'validated' && of(c).yes === 0)
  out.push(
    ...few(
      bold,
      (c) => ({ id: `bold:${c.id}`, says: `${q(c)} says validated, but nothing backs it.`, cards: [c.id], ask: 'What would it take to call this validated? Suggest the smallest test.', objection: true }),
      (all) => ({ id: `bold:${all.length}:${all[0].id}`, says: `${all.length} cards say validated with nothing behind them.`, cards: all.map((c) => c.id), ask: 'These say validated with no evidence. Which of them worries you most, and what would settle it?', objection: true }),
    ),
  )
  const torn = named.filter((c) => c.validation !== 'invalidated' && of(c).yes > 0 && of(c).no > 0)
  out.push(...torn.slice(0, 2).map((c) => ({ id: `torn:${c.id}:${of(c).yes}-${of(c).no}`, says: `What we learned about ${q(c)} disagrees: ${of(c).yes} for, ${of(c).no} against.`, cards: [c.id], ask: 'The evidence here disagrees. What does each side rest on, and which would you trust?' })))

  const done = doneCols(ws.pieces.filter((p) => !!p.kanban))
  const late = ws.tasks.filter((t) => overdue(t, isFinished(t, done)))
  if (late.length) {
    const cards = [...new Set(late.flatMap((t) => (t.cardId ? [t.cardId] : [])))]
    out.push({ id: `late:${late.map((t) => t.id).sort().join().slice(0, 80)}`, says: late.length === 1 ? `“${cut(late[0].title, NAMED)}” is late.` : `${late.length} tasks are late.`, cards, ask: "What's late, and what should move so the rest still fits?" }) // tokens-ok: an id's length
  }
  const bare = named.filter((c) => hasRole(c.type, 'pain') && c.validation !== 'validated' && !backing.has(c.id))
  out.push(
    ...few(
      bare,
      (c) => ({ id: `bare:${c.id}`, says: `Nobody has checked ${q(c)} yet.`, cards: [c.id], ask: 'How could we test this in a week, cheaply?' }),
      (all) => ({ id: `bare:${all.length}:${all[0].id}`, says: `${all.length} problems have no evidence yet.`, cards: all.map((c) => c.id), ask: 'Which of these problems should we test first, and how?' }),
    ),
  )
  const linked = new Set(ws.edges.flatMap((e) => [e.fromId, e.toId]))
  const alone = ws.cards.filter((c) => c.title.trim() && hasRole(c.type, 'bet') && !linked.has(c.id))
  if (alone.length) out.push({ id: `alone:${alone.length}:${alone[0].id}`, says: `${alone.length === 1 ? q(alone[0]) : plural(alone.length, 'idea')} ${alone.length === 1 ? "isn't" : "aren't"} linked to a problem.`, cards: alone.map((c) => c.id), ask: 'Which problem does this solve? Suggest the links.' })
  return out.slice(0, NOTICES_MAX)
}
