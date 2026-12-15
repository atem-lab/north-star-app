// Settings' later code (D-458, docs/specs/loads.md): its window and pages (D-491: fetched when the gear or your square
// is pressed, asked for ahead when the pointer comes to them; the gear works meanwhile), and the agent's page (the
// keys, the models, the provider's client), most of Settings' code and seen by few.
import { part } from '../../state/part'

export const settingsWindow = part('settings', 'opened', () => import('./Settings'), {
  waits: { as: 'caller', says: 'the gear works until the window is here' },
  fails: { as: 'caller', says: 'the gear’s ring red, and a line at the foot' },
})

export const agentSettings = part('settings: the agent', 'opened', () => import('../../agent/ui/AgentSettings'), {
  waits: { as: 'shaped', says: 'The agent’s settings' },
  fails: 'says',
})
