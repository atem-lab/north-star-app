// Settings' later code (D-458, docs/specs/loads.md): the agent's page (the keys, the models, the provider's client) is
// most of Settings' code and is seen by few.
import { part } from '../../state/part'

export const agentSettings = part('settings: the agent', 'opened', () => import('../../agent/ui/AgentSettings'), {
  waits: { as: 'soft', says: 'The agent’s settings', lines: 6 },
  fails: 'says',
})
