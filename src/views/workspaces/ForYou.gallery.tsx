import { example } from '../../gallery/example'
import { none } from '../../gallery/samples'
import { FEW, GLANCE, INVITES, ME, REQUESTS, sampleGlance } from '../../gallery/workspacesSamples'
import type { Glance } from '../../model/glance'
import { workspaceHues } from './glanceWords'
import { AwayPanel, WaitingPanel } from './ForYou'

// Your tasks looked at two hours ago, one asking to join Pazar.
const glances: Record<string, Glance> = Object.fromEntries(FEW.map((w) => [w.id, sampleGlance(w.id, { ...GLANCE[w.id], tasksSeen: Date.now() - 2 * 3_600_000, asking: w.id === 'w-pazar' ? 1 : 0 })])) // tokens-ok: two hours in ms
const hues = workspaceHues(FEW, INVITES.map((i) => i.workspaceId))
const W = 300 // tokens-ok: --side-w, the margin note's width

export default example({
  name: 'What waits for you',
  place: 'screens/workspaces',
  file: 'src/views/workspaces/ForYou.tsx',
  note: 'the workspaces page’s margin note (D-480, D-510): two lists with no box, each under a rule with its count; what waits for you, people first with their buttons, then your tasks by when they’re due in their workspace’s colour; under it what happened while you were away (four, then all); each is not drawn at all when it has nothing. On the page a ground with no edge lies behind them (Workspaces.module.css `.side::before`)',
  states: {
    waiting: { size: [W, 760], render: () => <WaitingPanel user={ME} workspaces={FEW} glances={glances} invites={INVITES} requests={REQUESTS} hues={hues} onOpen={none} onError={none} /> },
    'address not confirmed': { size: [W, 300], render: () => <WaitingPanel user={{ ...ME, confirmed: false }} workspaces={[]} glances={{}} invites={[]} requests={[]} hues={hues} onOpen={none} onError={none} /> },
    'nothing waits: not drawn': { size: [W, 120], render: () => <WaitingPanel user={ME} workspaces={FEW} glances={{}} invites={[]} requests={[]} hues={hues} onOpen={none} onError={none} /> },
    'while you were away': { size: [W, 520], render: () => <AwayPanel workspaces={FEW} glances={glances} hues={hues} /> },
    'nobody worked: not drawn': { size: [W, 120], render: () => <AwayPanel workspaces={FEW} glances={{}} hues={hues} /> },
  },
})
