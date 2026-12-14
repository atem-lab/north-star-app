// The workspaces page's words and colours (D-480, docs/specs/workspaces-page.md): what someone did, said in a line;
// when a task is due, as a group; each workspace's own colour. Pure: the page, its parts and their galleries read them.
import type { CSSProperties } from 'react'
import type { ChangeKind } from '../../model/changeLog'
import type { SinceLine } from '../../data/glance'
import { ago } from '../../ui/foundation/ago'
import { today } from '../../model/tasks'
import { firstName, plural } from '../../model/words'

// What a kind of change reads as (the log holds kinds, never text, D-312); every card kind counts as cards.
const KIND_WORD: Partial<Record<ChangeKind, [string, string]>> = {
  labels: ['text', 'texts'],
  cells: ['cell', 'cells'],
  tasks: ['task', 'tasks'],
  edges: ['link', 'links'],
  pieces: ['piece', 'pieces'],
  documents: ['document', 'documents'],
  evidence: ['piece of evidence', 'pieces of evidence'],
}
const CARD_KINDS = new Set(['customers', 'problems', 'competitors', 'ideas', 'features', 'packages', 'places'])
const SAID = 3

// `8 cards, 2 tasks and a link`: the three things someone touched most.
export function workedOn(kinds: Record<string, number>): string {
  const counts: [string, string, number][] = []
  const cards = Object.entries(kinds).filter(([k]) => CARD_KINDS.has(k)).reduce((n, [, v]) => n + v, 0)
  if (cards) counts.push(['card', 'cards', cards])
  for (const [k, n] of Object.entries(kinds)) {
    const word = KIND_WORD[k as ChangeKind]
    if (word) counts.push([word[0], word[1], n])
  }
  const parts = counts
    .sort((a, b) => b[2] - a[2])
    .slice(0, SAID)
    .map(([one, many, n]) => (n === 1 ? `${/^[aeiou]/.test(one) ? 'an' : 'a'} ${one}` : `${n} ${many}`))
  if (!parts.length) return 'a few things'
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}

export const first = (name?: string) => (name && firstName(name)) || 'Someone'

// `Ayla worked on 8 cards and Jonas on 2 tasks, and 1 other`: the people who moved a workspace, newest first.
export function movedLine(lines: readonly SinceLine[], names: Record<string, string>, max: number): string {
  if (!lines.length) return ''
  const said = lines.slice(0, max).map((l, i) => `${first(names[l.by])} ${i === 0 ? 'worked on ' : 'on '}${workedOn(l.kinds)}`)
  const rest = lines.length - said.length
  const joined = said.length === 1 ? said[0] : `${said.slice(0, -1).join(', ')} and ${said[said.length - 1]}`
  return rest > 0 ? `${joined}, and ${plural(rest, 'other')}` : joined
}

// `40m ago`, `just now`, a date past eight weeks.
export const agoText = (t: number) => {
  const a = ago(t)
  return a === 'now' ? 'just now' : /^\d+[mhdw]$/.test(a) ? `${a} ago` : `on ${a}`
}

// When a task given to you is due, as the list of what waits for you groups it.
export type DueGroup = 'late' | 'soon' | 'week' | 'later'
export const DUE_GROUPS: readonly [DueGroup, string][] = [
  ['late', 'Late'],
  ['soon', 'Today and tomorrow'],
  ['week', 'This week'],
  ['later', 'Later, or no day'],
]
const DAY_MS = 86_400_000
const WEEK_DAYS = 7
export function dueGroup(due: string | undefined, now = today()): DueGroup {
  if (!due) return 'later'
  const days = Math.round((Date.parse(due) - Date.parse(now)) / DAY_MS)
  return days < 0 ? 'late' : days <= 1 ? 'soon' : days < WEEK_DAYS ? 'week' : 'later'
}

// Each workspace its own colour (`--ws-hue-1` … `-7`), given in the order they were made, so the first seven never
// share one and a workspace keeps its colour as others come and go before it… unless one made earlier is deleted.
// Invites take the next ones, after yours.
const HUES = 7
export function workspaceHues(made: readonly { id: string; createdAt?: number }[], invited: readonly string[] = []): Map<string, string> {
  const order = [...made].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0)).map((w) => w.id)
  return new Map([...order, ...invited].map((id, i) => [id, `var(--ws-hue-${(i % HUES) + 1})`]))
}
export const hueStyle = (hue: string | undefined) => ({ '--hue': hue ?? 'var(--ws-hue-2)' }) as CSSProperties
