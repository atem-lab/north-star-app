// The packs of card types past the Founder pack (D-522, docs/specs/card-types.md §9 phase 9): small sets that belong
// together, brought into a workspace as its own types (ops/bringTypes.ts), so whoever works there changes them as any
// type of their own. The Founder pack's six are in every workspace and stay as they are (D-499). Only their names here,
// what picking one needs; the types themselves (more.ts) come when one is picked.
export const PACKS = [
  { id: 'product', name: 'Product', line: 'Requests, bugs, releases and metrics, beside the six.' },
  { id: 'research', name: 'Research', line: 'Questions, interviews, findings and sources, beside the six.' },
  { id: 'sales', name: 'Sales', line: 'Accounts, deals and objections, beside the six.' },
] as const
export type PackId = (typeof PACKS)[number]['id']
export const isBundleId = (v: unknown): v is PackId => PACKS.some((p) => p.id === v)

// The bundle a type is shown under (D-530: the `+` menu's heads): the six Founder, one brought from a bundle that
// bundle, any other made here.
export const bundleOf = (t: { fixed: boolean; bundle?: string }): string => (t.fixed ? 'Founder' : (PACKS.find((p) => p.id === t.bundle)?.name ?? 'Made here'))
