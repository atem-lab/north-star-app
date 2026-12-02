import { example } from '../../gallery/example'
import { Spinner } from './Spinner'

export default example({
  name: 'Spinner',
  place: 'feedback/loading',
  also: ['motion/loops'],
  file: 'src/ui/primitives/Spinner.tsx',
  note: 'the one sign of work in a line (D-326, D-453): the cursor filled with the four accents, flowing; in colour and still under reduced motion; the caller’s class sizes it',
  states: {
    alone: () => <Spinner />,
    'in a line': () => (
      <p style={{ display: 'flex', gap: 'var(--space-2)', color: 'var(--fg-muted)' }}>
        <Spinner /> thinking…
      </p>
    ),
    'in a prompt': () => (
      <p style={{ display: 'flex', gap: 'var(--space-2)' }}>
        <Spinner /> <span style={{ color: 'var(--fg-dim)' }}>finding cards about pickup…</span>
      </p>
    ),
  },
})
