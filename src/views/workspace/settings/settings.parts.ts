// A workspace's pages in Settings (D-458, docs/specs/loads.md): card types (D-499), people (D-062), the agent key
// (D-427), one part fetched when the first of them is opened: few open them, and every workspace carried them.
import { part } from '../../../state/part'

export const workspacePages = part('settings: the workspace', 'opened', async () => {
  const [{ CardTypesSettings }, { PeopleSettings }, { WorkspaceKeySettings }] = await Promise.all([import('../cardTypes/CardTypesSettings'), import('./PeopleSettings'), import('./WorkspaceKeySettings')])
  return { CardTypesSettings, PeopleSettings, WorkspaceKeySettings }
}, {
  waits: { as: 'soft', says: 'The page', lines: 6 },
  fails: 'says',
})
