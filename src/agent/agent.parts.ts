// The agent's later code (D-458, docs/specs/loads.md).
import { part } from '../state/part'

// Claude's client: only for whoever uses a Claude model.
export const anthropicCode = part('anthropic', 'opened', () => import('./anthropic'), {
  waits: { as: 'caller', says: 'the agent’s line while it works; in Settings, the check button at work' },
  fails: { as: 'caller', says: 'the chat says what went wrong; in Settings, the line under the key' },
})
// Dev only: the stub that answers without a model. Declared only in dev, so the app's build has no file of it
// (tests/unit/devStub.test.ts holds that).
export const devStubCode = import.meta.env.DEV ? part('agent dev stub', 'opened', () => import('./devStub'), { waits: { as: 'caller', says: 'nothing: dev only' }, fails: { as: 'caller', says: 'nothing: dev only' } }) : null

// What stands beside the orb and its page (D-535): asked for ahead once the workspace is whole, so opening it is at once.
export const agentPanel = part('agent panel', 'opened', () => import('./ui/AgentPanel'), {
  waits: { as: 'caller', says: 'the orb, awake, until its panel comes' },
  fails: { as: 'caller', says: 'the orb says it couldn’t come, and pressed again it tries again' },
})

// The skills of the bundles (D-538 phase 3, skills/bundled.ts): a turn takes them as it starts, the `/` menu and the
// opening as they're drawn, so their text stays out of the workspace's code.
export const bundleSkills = part('bundles: their skills', 'opened', () => import('./skills/bundled'), {
  waits: { as: 'caller', says: 'the menu lists the app’s skills until the bundles’ come; a turn waits for them a moment' },
  fails: { as: 'caller', says: 'only the app’s skills: a bundle’s /name is read as a plain message' },
})
