// The note on the first opening of a day (D-535, docs/specs/agent-live.md §7): who did what since this person was last
// here, and what of theirs is due. Counts from the change log, never a model. Nothing worth saying, no note. Pure.
import type { ChangeEntry } from '../model/changeLog'
import { sinceLines } from '../model/glance'
import { firstName, plural } from '../model/words'

export type Morning = { says: string; cards: string[] }
type Task = { title: string; assignee?: string; due?: string; cardId?: string }

export function morningNote(o: { uid: string; since: number; today: string; changes: readonly ChangeEntry[]; names: Record<string, string>; tasks: readonly Task[]; isCard: (id: string) => boolean }): Morning | null {
  const others = o.changes.filter((c) => c.at > o.since && c.by !== o.uid)
  const lines = sinceLines(others)
  const first = lines[0]
  const n = first ? Object.values(first.kinds).reduce((a, b) => a + b, 0) : 0
  const who = first && (firstName(o.names[first.by] ?? '') || 'Someone')
  const mine = o.tasks.filter((t) => t.assignee === o.uid && !!t.due && t.due <= o.today)
  const parts = [
    ...(first ? [`${who} changed ${plural(n, 'thing')} since you were here${lines.length > 1 ? `, and ${plural(lines.length - 1, 'other')} did too` : ''}.`] : []),
    ...(mine.length ? [mine.length === 1 ? `“${mine[0].title}” is due.` : `${mine.length} of your tasks are due.`] : []),
  ]
  if (!parts.length) return null
  const cards = [...others.flatMap((c) => c.ids), ...mine.flatMap((t) => (t.cardId ? [t.cardId] : []))].filter(o.isCard)
  return { says: parts.join(' '), cards: [...new Set(cards)].slice(0, SEEN) }
}
const SEEN = 12
