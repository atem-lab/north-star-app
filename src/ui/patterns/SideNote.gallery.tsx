import { example } from '../../gallery/example'
import { SideNote } from './SideNote'

const box = { display: 'grid', gap: 'var(--space-2)', padding: 'var(--space-4)', background: 'var(--paper)', '--fg-dim': 'var(--on-paper-dim)', '--fg-strong': 'var(--on-paper)' } as React.CSSProperties

export default example({
  name: 'SideNote',
  place: 'overlays/settings',
  file: 'src/ui/patterns/SideNote.tsx',
  note: 'a line under a page’s name in a side list on paper (D-491): only what’s worth a glance; bold when something waits there',
  states: {
    quiet: () => (
      <div style={box}>
        <SideNote>Sam Kaya</SideNote>
      </div>
    ),
    'something waits': () => (
      <div style={box}>
        <SideNote waits>1 asking to join</SideNote>
      </div>
    ),
  },
})
