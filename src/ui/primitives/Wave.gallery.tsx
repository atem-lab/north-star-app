import { useState } from 'react'
import { example } from '../../gallery/example'
import { SOUND } from '../../gallery/samples'
import { Wave } from './Wave'

function Heard({ peaks, from = 0 }: { peaks?: number[]; from?: number }) {
  const [at, setAt] = useState(from)
  return <Wave peaks={peaks} at={at} length={724} onJump={setAt} />
}

export default example({
  name: 'Wave',
  place: 'forms/pickers',
  file: 'src/ui/primitives/Wave.tsx',
  note: 'a sound along its length (D-519): a press or a drag goes there, the arrows five seconds; a recording’s piece, its page and the bar that records',
  states: {
    'at rest': () => <Heard peaks={SOUND} />,
    'part played': () => <Heard peaks={SOUND} from={260} />,
    keyboard: {
      render: () => <Heard peaks={SOUND} from={260} />,
      setup: ({ root }) => root.querySelector<HTMLInputElement>('input')?.focus(),
    },
    'no wave known': { render: () => <Heard from={260} />, note: 'longer than an hour, or a file the browser can’t read: a line' },
    'being made': () => <Wave live peaks={SOUND.slice(0, 40)} />,
    'only looked at': () => <Wave peaks={SOUND} />,
  },
})
