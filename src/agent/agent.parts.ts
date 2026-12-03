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
