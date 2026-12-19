// A workspace's settings pages that come later (D-458, docs/specs/loads.md): the agent key (D-427), its form, its
// limits and its use, fetched when that page is opened in Settings; few open it, and every workspace carried it.
import { part } from '../../../state/part'

export const workspaceKeyPage = part('settings: the agent key', 'opened', () => import('./WorkspaceKeySettings'), {
  waits: { as: 'soft', says: 'The agent key’s page', lines: 6 },
  fails: 'says',
})
