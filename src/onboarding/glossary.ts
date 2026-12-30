// The app's own words, explained where the onboarding uses them (D-355): a lesson's body marks the first time each
// one comes up on a page, coloured, its meaning on hover or focus. Plain words, one short line each. Pure: vitest
// checks it. Add a word here when a lesson starts leaning on it. A word of one bundle's alone (a segment, a deal) is
// in that bundle's file, and joins these while it is installed (D-538 step 7, bundles/words.ts): `terms`' `more`.

export type Term = { id: string; forms: readonly string[]; meaning: string }

export const TERMS: readonly Term[] = [
  { id: 'workspace', forms: ['workspace', 'workspaces'], meaning: 'One project, a startup or anything else: its canvases, cards, tasks and the people working on it.' },
  { id: 'canvas', forms: ['canvas', 'canvases'], meaning: 'The big open space of a workspace, where every piece sits. You pan and zoom round it.' },
  { id: 'piece', forms: ['piece', 'pieces'], meaning: 'Anything placed on the canvas: a plane, a deck, a matrix, a table, a timeline, documents.' },
  { id: 'plane', forms: ['plane', 'planes'], meaning: 'A piece that holds cards and their links: a board to lay out one part of your thinking.' },
  { id: 'card', forms: ['card', 'cards'], meaning: 'One thing you know or believe, of a type that says what it is and what it holds.' },
  { id: 'link', forms: ['link', 'links'], meaning: 'A line from one card to another that says how they relate: solves, competes with, part of…' },
  { id: 'deck', forms: ['deck', 'decks'], meaning: 'A piece with columns of tasks (or cards), like a kanban board: to do, doing, done.' },
  { id: 'task', forms: ['task', 'tasks'], meaning: 'A piece of work on a deck: who does it, by when, and the card it is for.' },
  { id: 'timeline', forms: ['timeline', 'timelines'], meaning: "A piece showing a deck's tasks on a strip of days." },
  { id: 'matrix', forms: ['matrix', 'matrices'], meaning: 'A piece that scores rows against columns, like options against what matters.' },
  { id: 'package', forms: ['package', 'packages'], meaning: 'Several cards grouped into one, so they move, fold and get rated together.' },
  { id: 'section', forms: ['section', 'sections'], meaning: 'A named frame drawn round things to group them; it carries what is inside it.' },
  { id: 'focus', forms: ['focus'], meaning: 'Going inside one piece so it fills the screen. Esc comes back out.' },
  { id: 'edit mode', forms: ['edit mode'], meaning: 'The mode in which pieces can be moved, resized, renamed or deleted. Pressed on and off.' },
  { id: 'console', forms: ['console', 'consoles'], meaning: "A bar of buttons on the screen's foot: what you can do inside a piece, or with what's selected." },
  { id: 'dock', forms: ['dock', 'docks'], meaning: "The bar at the foot of the screen while you're in a focus: that piece's tools." },
  { id: 'side view', forms: ['side view'], meaning: 'Decks and days opened on the right of the screen, beside whatever you are looking at.' },
  { id: 'evidence', forms: ['evidence'], meaning: 'What backs a card or goes against it: an interview, a number, a source, with its date.' },
  { id: 'thread', forms: ['thread', 'threads'], meaning: 'A conversation of comments on one thing: a plane, a card, a text or a task.' },
]

// A body as plain runs and terms: only a term's first use in the text is marked, so a page never turns into a field of
// colour. Longest forms first (`edit mode` before `edit`); whole words only, any case.
export type TermBit = { text: string; term?: Term }

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
type Finder = { re: RegExp; byForm: Map<string, Term> }
// The app's words first: a bundle's form the app already has stays the app's.
function finder(list: readonly Term[]): Finder {
  const byForm = new Map<string, Term>()
  for (const t of list) for (const f of t.forms) if (!byForm.has(f.toLowerCase())) byForm.set(f.toLowerCase(), t)
  const forms = [...byForm.keys()].sort((a, b) => b.length - a.length)
  return { re: new RegExp(`(?<![\\p{L}\\p{N}'’-])(${forms.map(escape).join('|')})(?![\\p{L}\\p{N}'’-])`, 'giu'), byForm }
}
const APP = finder(TERMS)
const WITH = new WeakMap<readonly Term[], Finder>()
const finderWith = (more: readonly Term[]) => {
  if (!more.length) return APP
  let f = WITH.get(more)
  if (!f) WITH.set(more, (f = finder([...TERMS, ...more])))
  return f
}

// `more`: the words of the bundles installed here (bundles/words.ts' bundleTerms), kept the same array while they are.
export function terms(text: string, seen: Set<string> = new Set(), more: readonly Term[] = []): TermBit[] {
  const { re, byForm } = finderWith(more)
  const out: TermBit[] = []
  let at = 0
  for (const m of text.matchAll(re)) {
    const t = byForm.get(m[0].toLowerCase())
    if (!t || seen.has(t.id)) continue
    seen.add(t.id)
    if (m.index > at) out.push({ text: text.slice(at, m.index) })
    out.push({ text: m[0], term: t })
    at = m.index + m[0].length
  }
  if (at < text.length) out.push({ text: text.slice(at) })
  return out
}
