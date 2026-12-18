import { useLayoutEffect } from 'react'
import { example } from '../../gallery/example'
import { useRightColumn } from '../foundation/rightColumn'
import { RightTabs } from './RightTabs'

const OPENED = [
  { id: 'c1', kind: 'customer', name: 'Office workers' },
  { id: 'p1', kind: 'problem', name: 'Lunch is the same every day' },
  { id: 't1', kind: 'task', name: 'Call ten offices' },
]
function Some({ n, front }: { n: number; front: string }) {
  useLayoutEffect(() => {
    useRightColumn.setState({ things: OPENED.slice(0, n), front })
    return () => useRightColumn.setState({ things: [], front: null })
  }, [n, front])
  return (
    <div style={{ width: 'var(--panel-w)' }}>
      <RightTabs />
    </div>
  )
}

export default example({
  name: 'RightTabs',
  place: 'panels/frame',
  file: 'src/ui/patterns/RightTabs.tsx',
  note: 'the right side is one column holding the things you opened (D-516), by these tabs over the panel’s own head: three at most, the last opened in front; nothing while there is only one',
  states: {
    'two opened': { render: () => <Some n={2} front="p1" /> },
    'three, the first in front': { render: () => <Some n={3} front="c1" /> },
  },
})
