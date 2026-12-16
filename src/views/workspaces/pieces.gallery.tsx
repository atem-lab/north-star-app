import { example } from '../../gallery/example'
import { none } from '../../gallery/samples'
import { FEW, GLANCE, sampleGlance, worldOf } from '../../gallery/workspacesSamples'
import { workspaceHues } from './glanceWords'
import { WorkspaceTile } from './pieces'

const hues = workspaceHues(FEW)
// Your workspaces in Firebase in memory, so who is in each now comes as it does on the page (presence).
const world = () => worldOf({ workspaces: FEW })
const tile = (i: number, big = false) => () => {
  const w = FEW[i]
  return <WorkspaceTile w={w} uid="demo" glance={sampleGlance(w.id, { ...GLANCE[w.id], asking: i === 0 ? 1 : 0 })} hue={hues.get(w.id)} big={big} onOpen={none} onMenu={none} />
}

export default example({
  name: 'Workspace tile',
  place: 'screens/workspaces',
  file: 'src/views/workspaces/pieces.tsx',
  note: 'a workspace on the workspaces page (D-480): square, in its own colour; what moved while you were away in one line, who did it, who’s in it now, what waits for you there, its picture tilted in the corner',
  states: {
    'the one you left': { size: [900, 380], world, render: tile(0, true) },
    'moved while you were away': { size: [420, 300], world, render: tile(1) },
    'yours late': { size: [420, 300], world, render: tile(2) },
    'you can read it, someone in it': { size: [420, 300], world, render: tile(3) },
    'nothing new, nothing pictured': { size: [420, 300], world, render: tile(4) },
    'only talk moved': {
      size: [420, 300],
      note: 'nothing changed on its canvases, but someone wrote in Talk since your visit (REFACTOR-PLAN D3): who wrote, where, whether it mentions you',
      render: () => <WorkspaceTile w={FEW[4]} uid="demo" glance={sampleGlance(FEW[4].id, { ...GLANCE[FEW[4].id], visited: Date.now() - 2 * 3_600_000, threads: [{ id: 'c9', uid: 'u0', lastUid: 'u0', lastName: 'Lale Şen', lastAt: Date.now() - 1_200_000, mentions: ['demo'] }] })} hue={hues.get(FEW[4].id)} onOpen={none} onMenu={none} />, // tokens-ok: made-up times in ms
    },
    'its glance not made yet': { size: [420, 300], note: 'the server hasn’t made this workspace’s glance yet (docs/specs/glance.md): its line soft until it comes', render: () => <WorkspaceTile w={FEW[1]} uid="demo" glance={undefined} hue={hues.get(FEW[1].id)} onOpen={none} onMenu={none} /> },
    'its glance couldn’t be fetched': { size: [420, 300], note: 'asking the server for it failed: said, and asked again on the next opening', render: () => <WorkspaceTile w={FEW[1]} uid="demo" glance={undefined} unfetched hue={hues.get(FEW[1].id)} onOpen={none} onMenu={none} /> },
  },
})
