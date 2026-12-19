import { example } from '../../gallery/example'
import { none, SOUND } from '../../gallery/samples'
import { Button } from '../primitives/Button'
import { CloseIcon, PiecePauseIcon } from '../primitives/hudIcons'
import { Wave } from '../primitives/Wave'
import { FootBar } from './FootBar'

const row = (
  <>
    <Button icon size="md" label="pause" onClick={none}>
      <PiecePauseIcon />
    </Button>
    <span>4:23</span>
    <Wave live peaks={SOUND.slice(0, 60)} />
    <Button icon label="stop" onClick={none}>
      <CloseIcon />
    </Button>
  </>
)

export default example({
  name: 'FootBar',
  place: 'feedback/notices',
  file: 'src/ui/patterns/FootBar.tsx',
  note: 'something going on while the app is used (D-519): what plays, what is being recorded; the toast shows over it',
  states: {
    'a row': { size: 'full', render: () => <FootBar label="What plays">{row}</FootBar> },
    'with a line over it': { size: 'full', render: () => <FootBar label="Recording" note="It goes on the canvas: everyone in this workspace can hear it.">{row}</FootBar> },
  },
})
