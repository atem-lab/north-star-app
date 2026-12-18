import { example } from '../../../gallery/example'
import { Button } from '../../../ui/primitives/Button'
import { FitIcon, CompassIcon, DocsIcon, ThreadsIcon } from '../../../ui/primitives/hudIcons'
import { PhoneSpine } from './PhoneSpine'

// The spine's own parts are given by WorkspaceScreen; here plain stand-ins, so the bar and its sheet show alone.
const props = {
  name: 'Pazar',
  doing: 'On the canvas',
  actions: (
    <>
      <Button icon size="md" label="fit"><FitIcon /></Button>
      <Button icon size="md" label="find"><CompassIcon /></Button>
    </>
  ),
  pages: (
    <>
      <Button icon size="md" word="Talk" label="Talk"><ThreadsIcon /></Button>
      <Button icon size="md" word="Docs" label="Docs"><DocsIcon /></Button>
    </>
  ),
  people: null,
  settingsBadge: 1,
}

export default example({
  name: 'PhoneSpine',
  place: 'hud/navigation',
  file: 'src/views/workspace/canvas/PhoneSpine.tsx',
  note: 'a workspace on a phone (D-511): the spine’s paper along the foot, the workspace’s name the way to the rest; a part, fetched only on a phone',
  states: {
    'the bar': { size: 'full', render: () => <PhoneSpine {...props} /> },
    'the sheet': {
      size: 'full',
      note: 'the spine opened over the whole screen above the bar; a page picked closes it',
      render: () => <PhoneSpine {...props} />,
      setup: (c) => c.click('[data-phone-bar] [aria-haspopup="dialog"][aria-expanded]'),
    },
  },
})
