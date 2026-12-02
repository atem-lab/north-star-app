import type { ReactNode } from 'react'
import { example } from '../../gallery/example'
import { Light, type LightState } from './Light'

// A thing the light can run round: round, a line for its edge, room for the glow.
const host = (state: LightState, word: ReactNode) => (
  <span tabIndex={0} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', height: 'var(--control-lg)', padding: '0 var(--space-4)', borderRadius: 'var(--radius-full)', boxShadow: 'inset 0 0 0 var(--line-w) var(--line)', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)' }}>
    {word}
    <Light state={state} />
  </span>
)

export default example({
  name: 'Light',
  place: 'feedback/loading',
  also: ['motion/loops'],
  file: 'src/ui/primitives/Light.tsx',
  note: 'the light of work (D-453): black and white at rest; what works has the four accents running round its edge, and the work ends as a whole ring, green or red; steady under reduced motion',
  states: {
    'at work': () => host('work', 'opening the document'),
    'ready (point at it, or tab to it)': () => host('ready', 'save'),
    'it went well': () => host('well', 'saved'),
    'it did not': () => host('ill', 'not saved'),
    'round a panel': () => (
      <div style={{ position: 'relative', width: 'calc(var(--control-xl) * 6)', padding: 'var(--space-4)', borderRadius: 'var(--radius-window)', boxShadow: 'inset 0 0 0 var(--line-w) var(--line)', color: 'var(--fg-muted)' }}>
        interviews.md
        <Light state="work" />
      </div>
    ),
  },
})
