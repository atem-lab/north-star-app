import { example } from '../../gallery/example'
import { Lamp } from './Lamp'

export default example({
  name: 'Lamp',
  place: 'feedback/loading',
  file: 'src/ui/primitives/Lamp.tsx',
  note: 'how something went (D-466): a small red light before the words of what failed, still; a button’s lamp in size',
  states: {
    alone: () => <Lamp />,
    'before words': () => (
      <p style={{ margin: 0, color: 'var(--fg-muted)', fontSize: 'var(--text-sm)' }}>
        <Lamp />
        This couldn’t be fetched. Check your connection, then try again.
      </p>
    ),
  },
})
