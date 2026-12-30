// A bundle's words, fetched when used (D-458, docs/specs/loads.md).
import { part } from '../../../state/part'

// A bundle's words (D-538 step 7, bundles/words.ts): the agent's map as a turn starts (agent/ui/agentStore.ts), a
// lesson's coloured words as the player opens (onboarding/Pages.tsx, asked for ahead with it by LessonChip). So the
// bundles' files stay out of the workspace's code. Declared here, not in src/bundles, which is pure,
// and apart from bundles.parts.ts, which the lesson chip would bring into the workspaces page's load.
export const bundleWords = part('bundles: their words', 'opened', () => import('../../../bundles/words'), {
  waits: { as: 'caller', says: 'a lesson shows its words plain until they come; the agent’s first turn waits a moment longer' },
  fails: { as: 'caller', says: 'nothing: the lesson reads plain, the agent’s map has no bundle words' },
})
