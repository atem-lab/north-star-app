// What a workspace is for (D-530, docs/specs/bundles.md): its use cases, several at once, kept in its doc (`uses`).
// Each brings a bundle of card types: Founder's six are code and only shown, the others come in as the workspace's own.
// Nothing ticked is a workspace with no card types until someone makes one.
import { USE_IDS, type UseId } from './shapes'
import type { PackId } from './packs'

export type UseCase = { id: UseId; name: string; line: string; bundle: PackId | 'founder' }

export const USES: readonly UseCase[] = [
  { id: 'idea', name: 'Test an idea', line: 'Who has the problem, what they use today, what to build.', bundle: 'founder' },
  { id: 'build', name: 'Build and ship', line: 'What people ask for, what breaks, what goes out when.', bundle: 'product' },
  { id: 'learn', name: 'Learn from people', line: 'Questions, interviews and what they taught you.', bundle: 'research' },
  { id: 'sell', name: 'Sell', line: 'Companies, deals, and why they say no.', bundle: 'sales' },
]

// The name a type's bundle (packs/index.ts' `bundleOf`) is shown by, as Bundles names it (D-530: the `+` menu's heads;
// D-538 phase 4 step 4.5c); a type in none was made here.
export const bundleName = (bundle: string | undefined): string => USES.find((u) => u.bundle === bundle)?.name ?? 'Made here'

// A workspace's use cases as read: the known ones, each once, in the list's order. A workspace made before use cases
// (no `uses`) was for testing an idea: the six were always there.
export function usesOf(w: { uses?: unknown } | null | undefined): UseId[] {
  if (!w || !('uses' in w) || w.uses === undefined) return ['idea']
  const given = Array.isArray(w.uses) ? w.uses : []
  return USE_IDS.filter((id) => given.includes(id))
}

// Which of Test an idea's six a workspace shows (D-538 phase 4 step 4.5c): each it holds as a type of its own (what
// installing it writes, read with the first things; taking it out deletes those with no cards), each that still has
// cards there (a card is never left with no type to read), and all six where its use cases say it tests an idea and
// nothing was written yet (a workspace from before step 4.3, until step 5's move writes them).
export function sixShown(uses: readonly UseId[], here: ReadonlySet<string>, six: readonly { id: string }[]): Set<string> {
  return new Set(six.filter((t) => here.has(t.id) || uses.includes('idea')).map((t) => t.id))
}
