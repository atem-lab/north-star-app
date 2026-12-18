import { example } from '../../gallery/example'
import { Hud } from './Hud'

export default example({
  name: 'Hud',
  place: 'hud/layout',
  file: 'src/ui/patterns/Hud.tsx',
  note: 'the workspaces page’s: North Star top left, you and the gear bottom left; placed on the screen, so shown in the whole middle',
  states: {
    'the workspaces page': { size: 'full', note: 'North Star where the spine has it (D-480, D-496)', render: () => <Hud /> },
    'folded: the page moved down': { size: 'full', note: 'the name faded, the colour cursor alone where the folded spine has it, no ground (D-510)', render: () => <Hud folded /> },
    'a phone: the bar': { size: 'full', note: 'the bar at the foot, fetched on a phone (D-511; PhoneBar’s own page shows its menu)', render: () => <Hud phone onFind={() => {}} onNew={() => {}} onJoin={() => {}} onFile={() => {}} /> },
  },
})
