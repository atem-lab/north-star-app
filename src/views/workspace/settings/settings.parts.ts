// A workspace's pages in Settings (D-458, docs/specs/loads.md): people (D-062), the agent key
// (D-427), one part fetched when the first of them is opened: few open them, and every workspace carried them.
import { part } from '../../../state/part'

export const workspacePages = part('settings: the workspace', 'opened', async () => {
  const [{ PeopleSettings }, { WorkspaceKeySettings }] = await Promise.all([import('./PeopleSettings'), import('./WorkspaceKeySettings')])
  return { PeopleSettings, WorkspaceKeySettings }
}, {
  waits: { as: 'soft', says: 'The page', lines: 6 },
  fails: 'says',
})
