import { example } from '../../gallery/example'
import { none } from '../../gallery/samples'
import { NOT_FETCHED } from '../../state/reload'
import { Button } from '../primitives/Button'
import { Failed } from './Failed'

export default example({
  name: 'Failed',
  place: 'feedback/loading',
  file: 'src/ui/patterns/Failed.tsx',
  note: 'what failed, one way everywhere (D-466): the red lamp, why in the page’s grey, the one button that puts it right, the way back when there’s nowhere else; in its place, or a whole page in the middle',
  states: {
    'a part, in its place': () => (
      <div style={{ width: 'calc(var(--control-xl) * 7)' }}>
        <Failed says={NOT_FETCHED}>
          <Button size="sm" tone="main" onClick={none}>
            try again
          </Button>
        </Failed>
      </div>
    ),
    'words alone': () => <Failed says="This document’s shared text couldn’t be opened." />,
    'a whole page': {
      size: 'full',
      render: () => (
        <Failed says="Part of this workspace couldn’t be read." page>
          <Button size="lg" tone="main" onClick={none}>
            reload
          </Button>
          <Button size="lg" onClick={none}>
            ← back to workspaces
          </Button>
        </Failed>
      ),
    },
  },
})
