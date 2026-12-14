import { example } from '../../gallery/example'
import { none } from '../../gallery/samples'
import { setDemoGlance } from '../../data/glance'
import { FEW, GLANCE } from '../../gallery/workspacesSamples'
import { workspaceHues } from './glanceWords'
import { WorkspaceTile, type Glance } from './pieces'

const hues = workspaceHues(FEW)
const glanceOf = (wid: string): Glance => ({ tasks: GLANCE[wid]?.tasks ?? [], since: GLANCE[wid]?.since ?? [], names: GLANCE[wid]?.names ?? {}, newTasks: GLANCE[wid]?.newTasks ?? 0 })
const tile = (i: number, big = false) => () => {
  setDemoGlance(GLANCE)
  const w = FEW[i]
  return <WorkspaceTile w={w} uid="demo" visit={{ visited: GLANCE[w.id]?.visited }} glance={glanceOf(w.id)} asking={i === 0 ? 1 : 0} hue={hues.get(w.id)} big={big} onOpen={none} onMenu={none} />
}

export default example({
  name: 'Workspace tile',
  place: 'screens/workspaces',
  file: 'src/views/workspaces/pieces.tsx',
  note: 'a workspace on the workspaces page (D-480): square, in its own colour; what moved while you were away in one line, who did it, who’s in it now, what waits for you there, its picture tilted in the corner',
  states: {
    'the one you left': { size: [900, 380], render: tile(0, true) },
    'moved while you were away': { size: [420, 300], render: tile(1) },
    'yours late': { size: [420, 300], render: tile(2) },
    'you can read it, someone in it': { size: [420, 300], render: tile(3) },
    'nothing new, nothing pictured': { size: [420, 300], render: tile(4) },
  },
})
