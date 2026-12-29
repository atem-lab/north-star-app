// Bundles' later code (D-458, docs/specs/loads.md).
import { part } from '../../../state/part'

// Bundles, beside the canvas and as the page (D-538 phase 2 step 3): the first time it's opened, asked for as its button
// is pointed at. Its writes (data/bundles.ts, data/cardTypes.ts) come with it.
export const bundlesPlace = part('bundles', 'opened', () => import('./BundlesPlace'), {
  waits: { as: 'shaped', says: 'the bundles' },
  fails: 'says',
})

// How the types link, changed (D-517's map, TypeMap.tsx): fetched when `edit links` is pressed on Bundles' map.
export const typeLinks = part('bundles: how types link', 'opened', () => import('../cardTypes/TypeMap'), {
  waits: { as: 'soft', says: 'The map of links coming', lines: 3 },
  fails: 'says',
})
