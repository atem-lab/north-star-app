// The value lists a card's fields take (D-137, D-138, D-361), apart from cards.ts so the Founder pack (packs/founder.ts)
// reads them without reading cards.ts, which reads the pack. cards.ts and data/cards.ts give them under the same names.
export type Validation = 'hypothesis' | 'testing' | 'validated' | 'invalidated'
export const VALIDATIONS: Validation[] = ['hypothesis', 'testing', 'validated', 'invalidated']
// One priority scale for features and tasks (D-361: written five times).
export const PRIORITIES = ['P1', 'P2', 'P3'] as const
export const FEATURE_PRIORITIES: string[] = [...PRIORITIES]
export const FEATURE_STATUSES = ['idea', 'planned', 'building', 'shipped']
// Every card status: customers', problems' and ideas', then features'.
export const ALL_STATUSES = [...VALIDATIONS, ...FEATURE_STATUSES]
export const FEATURE_IMPACTS = ['low', 'medium', 'high']
export const FEATURE_EFFORTS = ['S', 'M', 'L']
