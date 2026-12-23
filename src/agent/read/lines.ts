// One line per thing, the same everywhere the read layer lists them (map, view, query, search, get):
//   c12 · problem · "Founders can't price" · testing +2 −1 · #pricing · for c3 · ⧉ also on p4 "Rivals"
import { fieldFullName } from '../../model/cardFields'
import { clock } from '../../model/words'
import { matchedList, hasField, typeCan, typeWord } from '../../model/cardTypes'
import type { Card } from '../../model/cards'
import { FOR, READ_ORDER } from '../../model/edges'
import { kindOf, type Label } from '../../model/labels'
import { kindOfPiece, KIND_NAME } from '../../model/pieces'
import type { Task, KanbanSetup } from '../../data/tasks'
import type { MatrixSetup } from '../../model/matrix'
import { axisTypes, entriesOf, nounOf } from '../../model/matrix'
import type { TableSetup } from '../../model/table'
import { colName } from '../../model/table'
import { tableRows } from '../../model/lens'
import { heldCards } from '../../model/kanbanCards'
import { derive, nameOf, shownTasks, timelineDecks, type Derived, type P } from './derive'
import type { Ids } from './ids'
import { count, q, oneLine } from './text'
import { fieldsSaid } from './ownTypes'
import type { ReadWs } from './types'
import { isFinished, overdue } from '../../model/tasks'
import { ageWord, daysSince, meaningOf, MEANING_WORDS } from '../../model/stage'

// Link kinds in the chain's order, then the rest; to it after from it.
const linkRank = (k: string) => (k.startsWith('←') ? 100 : 0) + ((READ_ORDER as readonly string[]).indexOf(k.replace('←', '')) + 1 || 50)

export type CardLineOpts = { links?: boolean; tags?: boolean; planes?: boolean; except?: string; max?: number }

// A made type's stage (D-536): its value, what it means and for how long, when nothing else stands by its badge.
function stageSaid(c: Card, d: Derived, now: number): string | undefined {
  const t = d.ownTypes.get(c.type)
  const stage = t?.stage
  if (!t || !stage || t.face.head !== stage.key) return undefined
  const v = c.values?.[stage.key]
  const means = meaningOf(stage, v)
  if (typeof v !== 'string' || !means) return undefined
  const days = means === 'going' ? daysSince(c.stageAt, now) : undefined
  return `${oneLine(v, 30)} (${MEANING_WORDS[means]}${days !== undefined ? `, ${ageWord(days)}` : ''})`
}

// What a card says after its type: status and evidence, a competitor's regions, a feature's plan, a package's contents.
function cardHead(c: Card, d: Derived, now: number): string[] {
  const f = d.facts.get(c.id)
  const out: string[] = []
  if (c.validation) {
    const p = f?.proof
    out.push(`${c.validation}${p ? ` +${p.supports} −${p.contradicts}` : ''}${f?.clash ? ' !' : ''}`)
  }
  // Its type's own fields (D-499): regions, then the plan's, as it had them; what it holds; its list's rows.
  const own = (k: string) => hasField(c.type, k)
  if (own('regions') && c.regions?.length) out.push(c.regions.join(', '))
  for (const x of [own('priority') && c.priority, own('status') && c.status, own('impact') && c.impact && `impact ${c.impact}`, own('effort') && c.effort && `effort ${c.effort}`]) if (x) out.push(x)
  // A made type's fields on its face, by their labels (D-517).
  const stage = stageSaid(c, d, now)
  if (stage) out.push(stage)
  out.push(...fieldsSaid(c, d.ownTypes))
  // What its type counts and how far along what is inside it is (D-536): worked out, never set, so never written back.
  const worked = [...(f?.counted ?? []).map((k) => `${k.value} ${k.words}`), ...(f?.progress ? [`${f.progress.done}/${f.progress.all} inside done`] : [])]
  if (worked.length) out.push(`worked out, never set: ${worked.join(', ')}`)
  if (typeCan(c.type, 'holds')) out.push(`holds ${f?.meta ?? 'nothing'}`)
  const list = matchedList(c.type)
  if (list) {
    const n = d.featuresOf.get(c.id)?.length ?? 0
    if (n) out.push(count(n, list.one))
  }
  // A made type's list rows (phase 4.3).
  const rows = d.rowsOf.get(c.id)?.length ?? 0
  const ownList = d.listsOf.get(c.type)
  if (rows && ownList) out.push(count(rows, ownList.one))
  return out
}

export function cardLine(ws: ReadWs, ids: Ids, c: Card, o: CardLineOpts = {}): string {
  const d = derive(ws)
  const parts = [ids.short('card', c.id), c.type, q(c.title, o.max ?? 80), ...cardHead(c, d, ws.now ?? Date.now())]
  if (o.tags !== false && c.tags?.length) parts.push(c.tags.map((t) => `#${t}`).join(' '))
  if (o.links !== false) {
    const links = d.linksOf.get(c.id) ?? []
    const fors = links.filter((e) => e.kind === FOR && e.fromId === c.id && d.cards.has(e.toId)).map((e) => ids.short('card', e.toId))
    if (fors.length) parts.push(`for ${fors.join(' ')}`)
    const parent = d.folds.parentOf.get(c.id)
    if (parent) parts.push(`part of ${ids.short('card', parent)}`)
    // The other links by kind: `solves c4 c7` from it, `←solves c2` to it; past six, counts by kind.
    const other = links.filter((e) => d.cards.has(e.fromId) && d.cards.has(e.toId) && !(e.kind === FOR && e.fromId === c.id) && !(e.kind === 'part-of' && e.fromId === c.id && e.toId === parent))
    const byKind = new Map<string, string[]>()
    for (const e of other) {
      const key = e.fromId === c.id ? e.kind : `←${e.kind}`
      byKind.set(key, [...(byKind.get(key) ?? []), ids.short('card', e.fromId === c.id ? e.toId : e.fromId)])
    }
    const kinds = [...byKind].sort((a, b) => linkRank(a[0]) - linkRank(b[0]) || (a[0] < b[0] ? -1 : 1))
    if (other.length > 6) parts.push(`links: ${kinds.map(([k, l]) => `${k} ${l.length}`).join(', ')}`)
    else for (const [k, l] of kinds) parts.push(`${k} ${l.join(' ')}`)
  }
  const t = d.facts.get(c.id)?.tasks
  if (t) parts.push(`☐ ${t.done}/${t.all}`)
  if (o.planes !== false) {
    const planes = (d.planesOf.get(c.id) ?? []).filter((p) => p !== o.except)
    if (planes.length && (planes.length > 1 || o.except !== undefined || planes[0] !== c.pieceId))
      parts.push(`⧉ ${o.except !== undefined ? 'also on' : 'on'} ${planes.map((p) => `${ids.short('piece', p)} ${q(d.nameById(p), 30)}`).join(', ')}`)
  }
  return parts.join(' · ')
}

// A task: `t4 "Write the pitch" · → u2 Bob · due 2026-11-10 (overdue) · for c3 "Anna" · P2 · ☐ 1/2 · #pitch`.
// `card`: the card it's for with its title (default), only its id, or left out (listed under that card).
export function taskLine(ws: ReadWs, ids: Ids, t: Task, o: { where?: boolean; card?: 'title' | 'id' | 'none'; days?: boolean } = {}): string {
  const d = derive(ws)
  const finished = isFinished(t, d.doneCols)
  const parts = [ids.short('task', t.id), q(t.title)]
  if (o.where) {
    const deck = d.pieces.get(t.pieceId)
    const col = deck?.kanban?.cols.find((c) => c.id === t.col)
    parts.push(`in ${deck ? `${ids.short('piece', deck.id)} ${q(d.pieceName(deck), 30)}` : '?'} · ${col?.name ?? t.col}${finished ? ' ✓' : ''}`)
  }
  if (t.assignee) parts.push(`→ ${ids.short('person', t.assignee)} ${t.assigneeName ?? nameOf(d, t.assignee)}`)
  if ((t.start || t.due) && o.days !== false) {
    const late = overdue(t, finished, d.today)
    parts.push([t.start && `from ${t.start}`, t.due && `due ${t.due}${late ? ' (overdue)' : ''}`].filter(Boolean).join(' '))
  }
  if (t.cardId && o.card !== 'none') {
    const c = d.cards.get(t.cardId)
    parts.push(c ? `for ${ids.short('card', c.id)}${o.card !== 'id' ? ` ${q(c.title, 40)}` : ''}` : 'for a card that is gone')
  }
  if (t.priority) parts.push(t.priority)
  if (t.checks?.length) parts.push(`☐ ${t.checks.filter((x) => x.done).length}/${t.checks.length}`)
  if (t.labels?.length) parts.push(t.labels.map((l) => `#${l}`).join(' '))
  return parts.join(' · ')
}

// Text: `x3 heading "Who we beat" (02)`, `x7 sticky "Ask Anna…" by Alice`.
export function textLine(ws: ReadWs, ids: Ids, l: Label, max = 80): string {
  const k = kindOf(l)
  const d = derive(ws)
  const text = k === 'title' ? [ws.workspace?.name, ws.workspace?.description].filter(Boolean).join(' — ') : l.text
  const level = k === 'heading' ? ({ heading: 'H1', subheading: 'H2', minor: 'H3' } as Record<string, string>)[l.size ?? 'heading'] : ''
  const parts = [ids.short('text', l.id), k === 'heading' ? `heading ${level}` : k === 'title' ? 'project title' : k, q(text, max)]
  if (l.kicker) parts.push(`(${oneLine(l.kicker, 20)})`)
  if (k === 'sticky' && (l.author || l.uid)) parts.push(`by ${l.author ?? nameOf(d, l.uid)}`)
  return parts.join(' ')
}

// A deck's columns with how many each holds: `todo 3 · doing 1 · done ✓ 2`.
export function deckCounts(ws: ReadWs, deck: P): { line: string; tasks: Task[] } {
  const d = derive(ws)
  const k = deck.kanban as KanbanSetup | undefined
  const tasks = shownTasks(ws, d, deck)
  const cols = k?.cols ?? []
  const line = cols
    .map((c) => {
      const n = tasks.filter((t) => t.col === c.id).length
      return `${c.name}${c.done ? ' ✓' : ''} ${n}${c.limit ? `/${c.limit}` : ''}`
    })
    .join(' · ')
  return { line, tasks }
}

// A piece's name in quotes; a nameless one (a document piece: its document's title) says so.
export const pieceTitle = (d: Derived, p: P) => (p.name || kindOfPiece(p) === 'media' ? q(d.pieceName(p), 60) : '(unnamed)')

// A piece in words, one line: kind, name, what it holds.
export function pieceLine(ws: ReadWs, ids: Ids, p: P): string {
  const d = derive(ws)
  const kind = kindOfPiece(p)
  const head = `${ids.short('piece', p.id)} ${KIND_NAME[kind]} ${pieceTitle(d, p)}`
  const stuck = p.stuckTo && d.pieces.get(p.stuckTo) ? ` · stuck to ${ids.short('piece', p.stuckTo)}` : ''
  return head + stuck + ' · ' + pieceSays(ws, ids, p)
}

const axisWords = (ids: Ids, d: Derived, a: MatrixSetup['rows']) => {
  const typed = a.items.filter((i) => !i.cardId).length
  const picked = a.items.filter((i) => i.cardId).length
  const parts: string[] = []
  if (a.type) parts.push(`every ${axisTypes(a).map(typeWord).join(' and ')}${a.plane && d.pieces.get(a.plane) ? ` on ${ids.short('piece', a.plane)}` : ''}${a.hide?.length ? ` (${a.hide.length} taken out)` : ''}`)
  if (picked) parts.push(count(picked, 'card'))
  if (typed) parts.push(count(typed, 'typed name'))
  return `${nounOf(a)}: ${parts.join(' + ') || 'nothing yet'}${a.unfold ? `, ${a.unfold === 'list' ? 'list rows' : 'criteria'} unfolded` : ''}`
}

// A rule as words: `type is feature`, `plane is not p2`.
export function ruleWords(ids: Ids, d: Derived, r: { field: string; not?: boolean; values: string[] }) {
  const vals = r.field === 'plane' ? r.values.map((v) => (d.pieces.get(v) ? ids.short('piece', v) : v)) : r.field === 'tag' ? r.values.map((v) => `#${v}`) : r.values
  return `${fieldFullName(r.field)} ${r.not ? 'is not' : r.field === 'title' ? 'has' : 'is'} ${vals.join(' or ')}`
}

// What a piece holds, in a few words.
export function pieceSays(ws: ReadWs, ids: Ids, p: P): string {
  const d = derive(ws)
  switch (kindOfPiece(p)) {
    case 'plane': {
      const cards = d.onPlane.get(p.id) ?? []
      const byType = new Map<string, number>()
      for (const c of cards) byType.set(c.type, (byType.get(c.type) ?? 0) + 1)
      const texts = ws.labels.filter((l) => l.pieceId === p.id).length
      return `${count(cards.length, 'card')}${byType.size ? ` (${[...byType].map(([t, n]) => `${n} ${t}`).join(', ')})` : ''}${texts ? ` · ${count(texts, 'text')}` : ''}`
    }
    case 'matrix': {
      const m = p.matrix as MatrixSetup | undefined
      if (!m) return 'not set up'
      const rows = entriesOf(m.rows, ws.cards, ws.listRows).length
      const cols = entriesOf(m.cols, ws.cards, ws.listRows).length
      const filled = ws.cells.filter((c) => c.matrixId === p.id && c.value !== undefined).length
      const cell = m.cell === 'scale' ? `scale ${m.steps.map((s) => s.label).join('/')}` : m.cell === 'number' ? `numbers${m.unit ? ` (${m.unit})` : ''}` : 'text'
      return `${rows} rows (${axisWords(ids, d, m.rows)}) × ${cols} columns (${axisWords(ids, d, m.cols)}) · cells: ${cell} · ${filled} filled`
    }
    case 'table': {
      const t = p.table as TableSetup | undefined
      if (!t) return 'not set up'
      const rows = tableRows(t, ws.cards).length
      const rules = t.manual ? 'rows typed by hand' : t.rows.rules.length ? `rows where ${t.rows.rules.map((r) => ruleWords(ids, d, r)).join(' and ')}` : 'every card'
      return `${count(rows, 'row')} (${rules}${t.rows.items.length ? ` + ${t.rows.items.length} added` : ''}) · columns: name, ${t.cols.map((c) => colName(c) + (c.unit ? ` (${c.unit})` : '')).join(', ')}`
    }
    case 'kanban': {
      const k = p.kanban as KanbanSetup | undefined
      if (k?.holds === 'cards') {
        const cards = heldCards(p, ws.cards)
        return `holds cards: ${count(cards.length, 'card')} by ${fieldFullName(k.colField ?? 'status')}${k.rowField ? ` × ${fieldFullName(k.rowField)}` : ''}${k.source?.rules.length ? ` (${k.source.rules.map((r) => ruleWords(ids, d, r)).join(' and ')})` : ''}`
      }
      const { line, tasks } = deckCounts(ws, p)
      const late = tasks.filter((t) => overdue(t, isFinished(t, d.doneCols), d.today)).length
      return `${count(tasks.length, 'task')}: ${line}${late ? ` · ${late} overdue` : ''}`
    }
    case 'timeline': {
      const decks = timelineDecks(ws, p)
      const n = decks.reduce((s, k) => s + shownTasks(ws, d, k).filter((t) => t.due || t.start).length, 0)
      const of = p.stuckTo && d.pieces.get(p.stuckTo) ? `days of ${ids.short('piece', p.stuckTo)}` : 'days of every deck on its canvas'
      return `${of}${decks.length && p.stuckTo && d.pieces.get(p.stuckTo)?.kind === 'plane' ? ` (${decks.map((k) => ids.short('piece', k.id)).join(', ')})` : ''} · ${count(n, 'task')} with days · rows by ${p.timeline?.rows ?? 'kanban'}`
    }
    case 'documents': {
      const kinds = p.documents?.kinds
      const n = ws.documents.filter((x) => !kinds?.length || kinds.includes(x.kind)).length
      return `${count(n, 'document')}${kinds?.length ? ` (${kinds.join(', ')})` : ''}`
    }
    case 'media': {
      const doc = p.docId ? d.docs.get(p.docId) : undefined
      return doc ? `shows ${ids.short('document', doc.id)} (${doc.kind}${doc.words ? `, ${doc.words} words` : ''}${doc.duration ? `, ${clock(doc.duration)} long` : ''})${p.crop ? ', only a part of the picture' : ''}${p.clip ? `, only ${clock(p.clip.start)}–${clock(p.clip.end)} of it` : ''}` : 'its document is not here (private or gone)'
    }
  }
}
