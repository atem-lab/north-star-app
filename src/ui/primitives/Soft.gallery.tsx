import { example } from '../../gallery/example'
import { Soft, SoftBox, SoftValue } from './Soft'

export default example({
  name: 'Soft',
  place: 'feedback/loading',
  also: ['motion/loops'],
  file: 'src/ui/primitives/Soft.tsx',
  note: 'what isn’t there yet, in its place (D-453): soft shapes with a slow light through them, black and white; they hold the room, and the content comes into focus over them; still under reduced motion',
  states: {
    'a text on its way': () => (
      <div style={{ width: 'calc(var(--control-xl) * 7)' }}>
        <Soft label="opening the document" lines={5} />
      </div>
    ),
    'lines of your own lengths': () => (
      <div style={{ width: 'calc(var(--control-xl) * 7)' }}>
        <Soft label="loading the thread" lines={[0.4, 0.82, 0.3, 0.66]} />
      </div>
    ),
    'a value in a line': () => (
      <p style={{ color: 'var(--fg-muted)', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)' }}>
        Jonas changed <SoftValue ch={2} /> cards · <SoftValue ch={1} /> tasks new for you
      </p>
    ),
    'things that aren’t text: a matrix’s cells': () => (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, var(--control-xs))', gridAutoRows: 'var(--control-xs)', gap: 'var(--space-3)' }}>
        {Array.from({ length: 8 }, (_, i) => (
          <SoftBox key={i} />
        ))}
      </div>
    ),
  },
})
