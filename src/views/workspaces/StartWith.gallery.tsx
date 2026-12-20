import { useState } from 'react'
import { example } from '../../gallery/example'
import type { UseId } from '../../model/shapes'
import { StartWith } from './StartWith'

// On a tile's colour, as the workspaces page draws it.
function OnTile({ start }: { start: UseId[] }) {
  const [uses, setUses] = useState(start)
  return (
    <div style={{ background: 'var(--ws-hue-1)', padding: 'var(--space-6)', width: 'var(--size-xl)' }}>
      <StartWith uses={uses} onChange={setUses} />
    </div>
  )
}

export default example({
  name: 'StartWith',
  place: 'screens/workspaces',
  file: 'src/views/workspaces/StartWith.tsx',
  note: 'what a new workspace starts with (D-530), on its tile under its name: the use cases ticked (several at once), the card types they bring as marks, and how many',
  states: {
    'testing an idea, to start': () => <OnTile start={['idea']} />,
    'building and selling': () => <OnTile start={['build', 'sell']} />,
    'all four': () => <OnTile start={['idea', 'build', 'learn', 'sell']} />,
    'nothing ticked': () => <OnTile start={[]} />,
  },
})
