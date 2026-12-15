import { example } from '../../gallery/example'
import { none } from '../../gallery/samples'
import { FEW, GLANCE, INVITES, ME, REQUESTS } from '../../gallery/workspacesSamples'
import type { Glance } from './pieces'
import { workspaceHues } from './glanceWords'
import { AwayPanel, WaitingPanel } from './ForYou'

const glances: Record<string, Glance> = Object.fromEntries(FEW.map((w) => [w.id, { tasks: GLANCE[w.id]?.tasks ?? [], since: GLANCE[w.id]?.since ?? [], names: GLANCE[w.id]?.names ?? {}, newTasks: GLANCE[w.id]?.newTasks ?? 0 }]))
const visits = Object.fromEntries(FEW.map((w) => [w.id, { visited: GLANCE[w.id]?.visited, tasks: Date.now() - 2 * 3_600_000 }])) // tokens-ok: two hours in ms
const hues = workspaceHues(FEW, INVITES.map((i) => i.workspaceId))
const W = 420

export default example({
  name: 'What waits for you',
  place: 'screens/workspaces',
  file: 'src/views/workspaces/ForYou.tsx',
  note: 'the workspaces page’s right column (D-480): what waits for you, people first with their buttons, then your tasks by when they’re due in their workspace’s colour; under it what happened while you were away; each is not drawn at all when it has nothing',
  states: {
    waiting: { size: [W, 760], render: () => <WaitingPanel user={ME} workspaces={FEW} glances={glances} visits={visits} asking={{ 'w-pazar': 1 }} invites={INVITES} requests={REQUESTS} hues={hues} onOpen={none} onError={none} /> },
    'address not confirmed': { size: [W, 300], render: () => <WaitingPanel user={{ ...ME, confirmed: false }} workspaces={[]} glances={{}} visits={{}} asking={{}} invites={[]} requests={[]} hues={hues} onOpen={none} onError={none} /> },
    'nothing waits: not drawn': { size: [W, 120], render: () => <WaitingPanel user={ME} workspaces={FEW} glances={{}} visits={{}} asking={{}} invites={[]} requests={[]} hues={hues} onOpen={none} onError={none} /> },
    'while you were away': { size: [W, 520], render: () => <AwayPanel workspaces={FEW} glances={glances} hues={hues} /> },
    'nobody worked: not drawn': { size: [W, 120], render: () => <AwayPanel workspaces={FEW} glances={{}} hues={hues} /> },
  },
})
