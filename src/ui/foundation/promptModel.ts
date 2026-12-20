// The prompt's data (D-222): one entry shape for every list in the prompt family (a menu, the right-click menu, a picker
// laid in place, a Select's options), and the rule that narrows it as you type. Drawn by PromptPanel / PromptList
// (src/ui/patterns), its rows by PromptRow (src/ui/primitives).
import type { ReactNode } from 'react'

// Whether shift or alt was held when a row was picked (D-281: ⇧↵ brings a card and goes on picking, ⌥↵ moves it).
export type How = { shift: boolean; alt: boolean }

export type PromptItem = {
  key: string
  label: ReactNode
  // Picked by a click or Enter; `'keep'` keeps the prompt open.
  onSelect: (how: How) => unknown
  // A row you tick (a filter's): a small box before the label, the prompt stays open.
  checked?: boolean
  // The value it has now (a Select's, the canvas you're on): its label cyan, `✓` at its end.
  current?: boolean
  // Colour of the tick or the glyph (a card's type, a link's kind).
  tone?: string
  // Dim words right after the label (a note's first line, `3 / 11 seen`).
  meta?: ReactNode
  // A second line under the label, wrapping (a skill's summary).
  sub?: ReactNode
  // A small magenta tag after it (`NEW`).
  badge?: string
  // Quieter than the rest (a folded summary row, something not open to you).
  faint?: boolean
  // Faint on the right: data about it (`01 LUNCH`, `7 pieces`), never a key (D-344).
  hint?: ReactNode
  // Before the label: what it is (`▦`, a card's `▌`).
  glyph?: ReactNode
  // A drawn icon (src/ui/icons) before the label, in place of a glyph (D-482).
  icon?: ReactNode
  // What you do most (D-482, docs/specs/overlays.md §3): a square with its icon over its word, side by side with the
  // others at the top of the menu, before the rows.
  quick?: boolean
  // A square drawn as a card's face (D-530): its tone a strip inside its left edge, the icon on top and the word at the
  // foot, both on that one left edge (the `+` menu's card types).
  face?: boolean
  // The squares it lies with under one name (D-530: a card type's bundle, `Founder`): squares of a group side by side
  // under its name and count, the groups in the order first met.
  group?: string
  // Its key in the prompt: typed alone, it puts the item first (not shown, D-344).
  letter?: string
  // Red: something that can't be taken lightly.
  danger?: boolean
  // Hangs under the item before it, off a line down from its glyph (go to's places inside a plane, D-201).
  indent?: boolean
  // What it holds folded under it: `▸ N inside` opens it (so does →, ← shuts it) (D-201).
  fold?: { open: boolean; count: number; noun?: string; onToggle: () => void }
  // Folded away under the item before it: shown only while searching (D-200).
  folded?: boolean
  // More words it's found by besides its label (a card's tags, its planes).
  words?: string
  // Shown only before anything is typed: a suggestion listed again further down.
  browse?: boolean
  // A pick of its own (D-503: a lens's `link to…`): picked, the panel turns into this list where it is, its field to
  // find in by the same rule, the keys in it; Escape goes back to where it was. `head` over it instead of the panel's.
  opens?: { head?: ReactNode; items: PromptEntry[] }
}

// A section's name in small caps (its `count` at the right); an empty heading is a plain rule (D-291, D-482).
export type PromptHeading = { key: string; heading: string; count?: ReactNode }

export type PromptEntry = PromptItem | PromptHeading

export const isHeading = (e: PromptEntry): e is PromptHeading => 'heading' in e

export const pickable = (entries: PromptEntry[]): PromptItem[] => entries.filter((e): e is PromptItem => !isHeading(e))

const text = (n: ReactNode): string => (typeof n === 'string' || typeof n === 'number' ? String(n) : '')
export const labelText = (i: PromptItem) => text(i.label)

// What's drawn as squares side by side: what you do most, when there are two or more (one alone stays a row).
export function squares(entries: PromptEntry[]): PromptItem[] {
  const quick = entries.filter((e): e is PromptItem => !isHeading(e) && !!e.quick && !e.danger)
  return quick.length > 1 ? quick : []
}

// The squares by their group (D-530), in the order first met; ungrouped ones are one group with no name.
export function squareGroups(quick: PromptItem[]): { name?: string; items: PromptItem[] }[] {
  const out: { name?: string; items: PromptItem[] }[] = []
  for (const q of quick) {
    const g = out.find((x) => x.name === q.group)
    if (g) g.items.push(q)
    else out.push({ name: q.group, items: [q] })
  }
  return out
}

// How a menu lays out what it shows (D-482): what you do most first (side by side), the rest as rows, deleting last
// (apart at the foot). Typed, the list is as it was found.
export function layMenu(entries: PromptEntry[], typed: string): PromptEntry[] {
  if (typed.trim()) return entries
  const quick: PromptEntry[] = squares(entries)
  const danger = entries.filter((e) => !isHeading(e) && e.danger)
  const rest = entries.filter((e) => !quick.includes(e) && !danger.includes(e))
  return [...quick, ...rest, ...danger]
}

// What a query shows. Nothing typed: everything but what's folded away. Typed: the items whose letter it is first, then
// those whose label (or words) hold it, then what `more` makes from it; no headings, no suggestions.
export function narrow(items: PromptEntry[], typed: string, more?: (typed: string) => PromptEntry[]): PromptEntry[] {
  const q = typed.trim().toLowerCase()
  if (!q) return items.filter((i) => isHeading(i) || !i.folded)
  const all = pickable(items).filter((i) => !i.browse)
  const keyed = q.length === 1 ? all.filter((i) => i.letter === q) : []
  const found = all.filter((i) => !keyed.includes(i) && `${labelText(i)} ${i.words ?? ''}`.toLowerCase().includes(q))
  return [...keyed, ...found, ...(more?.(typed.trim()) ?? [])]
}
