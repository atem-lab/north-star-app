import { example } from '../../gallery/example'
import { PhoneBar } from './PhoneBar'

const acts = { onFind: () => {}, onNew: () => {}, onJoin: () => {}, onFile: () => {} }

export default example({
  name: 'PhoneBar',
  place: 'hud/layout',
  file: 'src/ui/patterns/PhoneBar.tsx',
  note: 'the workspaces page’s HUD on a phone (D-511): the spine’s paper along the foot; a part, fetched only on a phone',
  states: {
    'the bar': { size: 'full', note: 'North Star (the menu), find, new, your square', render: () => <PhoneBar signedIn {...acts} /> },
    'the menu': {
      size: 'full',
      note: 'the whole screen, no margin: joining, bringing one in and settings live here',
      render: () => <PhoneBar signedIn {...acts} />,
      setup: (c) => c.click('[aria-haspopup="dialog"][aria-expanded]'),
    },
  },
})
