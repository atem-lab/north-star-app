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
    'a phone: the bar at the foot': { size: 'full', note: 'the spine’s paper along the foot: North Star (the menu), find, new, your square (D-511)', render: () => <Hud phone onFind={() => {}} onNew={() => {}} onJoin={() => {}} onFile={() => {}} /> },
    'a phone: the menu': {
      size: 'full',
      note: 'the whole screen, no margin: joining, bringing one in and settings live here (D-511)',
      render: () => <Hud phone onFind={() => {}} onNew={() => {}} onJoin={() => {}} onFile={() => {}} />,
      setup: (c) => c.click('[aria-haspopup="dialog"][aria-expanded]'),
    },
  },
})
