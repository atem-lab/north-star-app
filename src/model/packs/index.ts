// The packs of card types past the Founder pack (D-522, docs/specs/card-types.md §9 phase 9): small sets that belong
// together, brought into a workspace as its own types (ops/bringTypes.ts), so whoever works there changes them as any
// type of their own. The Founder pack's six are in every workspace and stay as they are (D-499). Only their names here,
// what picking one needs; the types themselves (more.ts) come when one is picked.
import { isSixId } from './founder'
export const PACKS = [
  { id: 'product', name: 'Product', line: 'Requests, bugs, releases and metrics, beside the six.' },
  { id: 'research', name: 'Research', line: 'Questions, interviews, findings and sources, beside the six.' },
  { id: 'sales', name: 'Sales', line: 'Accounts, deals and objections, beside the six.' },
] as const
export type PackId = (typeof PACKS)[number]['id']
// A bundle a type can have come with: Test an idea (its six, D-538 phase 4 step 4.3) or one of the packs.
export const isBundleId = (v: unknown): v is string => v === 'founder' || PACKS.some((p) => p.id === v)

// The bundle a type is shown under (D-530: the `+` menu's heads): the six Founder, one brought from a bundle that
// bundle, any other made here.
export const bundleOf = (t: { id: string; bundle?: string }): string => (isSixId(t.id) ? 'Founder' : (PACKS.find((p) => p.id === t.bundle)?.name ?? 'Made here'))
