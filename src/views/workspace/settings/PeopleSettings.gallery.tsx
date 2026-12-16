import { example } from '../../../gallery/example'
import { PAZAR } from '../../../gallery/canvas'
import { PeopleSettings } from './PeopleSettings'
import type { JoinRequest } from '../../../data/model'
import type { WithId } from '../../../data/hooks'

const AT = Date.UTC(2026, 9, 20, 7, 0)
const REQUESTS: WithId<JoinRequest>[] = [
  { id: 'rq-1', workspaceId: PAZAR.wid, uid: 'u-mert', name: 'Mert Yılmaz', email: 'mert@example.com', code: 'ABC123', createdAt: AT },
  { id: 'rq-2', workspaceId: PAZAR.wid, uid: 'u-sofia', name: 'Sofia Rossi', email: 'sofia@example.com', code: 'ABC123', createdAt: AT - 3600_000 },
  // An address not confirmed doesn't come with the request (D-474).
  { id: 'rq-3', workspaceId: PAZAR.wid, uid: 'u-ola', name: 'Ola Nowak', code: 'ABC123', createdAt: AT - 7200_000 },
]
const box = { width: 720, maxHeight: '78vh', overflow: 'auto', display: 'grid', gap: 'var(--space-8)' }

export default example({
  name: 'People settings',
  place: 'overlays/settings',
  file: 'src/views/workspace/settings/PeopleSettings.tsx',
  note: 'Settings → people (D-062, D-098): members, requests, invites, the code; members come from Firestore, none planted here, so the list is empty',
  states: {
    owner: { fixture: PAZAR, render: () => <div style={box}><PeopleSettings wid={PAZAR.wid} workspace={PAZAR.workspace} requests={REQUESTS} /></div> },
    'owner, no requests': {
      fixture: PAZAR,
      // One address invited, in Firebase in memory (D-494).
      world: () => ({ docs: { [`invites/${PAZAR.wid}_jo@example.com`]: { workspaceId: PAZAR.wid, email: 'jo@example.com', name: 'Pazar', memberCount: 3, invitedBy: 'demo', at: AT } } }),
      render: () => <div style={box}><PeopleSettings wid={PAZAR.wid} workspace={{ ...PAZAR.workspace, inviteCode: 'K7Q2MX' }} requests={[]} /></div>,
    },
    editor: { fixture: PAZAR, render: () => <div style={box}><PeopleSettings wid={PAZAR.wid} workspace={{ ...PAZAR.workspace, ownerId: 'u-ayla', roles: { ...PAZAR.workspace.roles, demo: 'editor', 'u-ayla': 'owner' } }} requests={REQUESTS} /></div>, note: 'not an owner: no requests, no code' },
  },
})
