// The agent's later code (D-458, docs/specs/loads.md).
import { part } from '../state/part'

// Claude's client: only for whoever uses a Claude model.
export const anthropicCode = part('anthropic', 'opened', () => import('./anthropic'))
// Dev only: the stub that answers without a model. Declared only in dev, so the app's build has no file of it
// (tests/unit/devStub.test.ts holds that).
export const devStubCode = import.meta.env.DEV ? part('agent dev stub', 'opened', () => import('./devStub')) : null
