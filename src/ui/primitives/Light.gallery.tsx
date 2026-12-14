import type { CSSProperties, ReactNode } from 'react'
import { example } from '../../gallery/example'
import { Light, type LightState, type LightWay } from './Light'

// Shapes the light keeps to: a square field, a box, a round dot-like pill (to show it keeps to any corner), a card.
const base: CSSProperties = { position: 'relative', display: 'inline-flex', alignItems: 'center', boxShadow: 'inset 0 0 0 var(--line-w) var(--line)', color: 'var(--fg-muted)', fontSize: 'var(--text-sm)' }
const SHAPES = {
  field: { ...base, width: 'calc(var(--control-xl) * 5)', height: 'var(--control-lg)', padding: '0 var(--space-3)', background: 'var(--wash-1)' },
  box: { ...base, width: 'calc(var(--control-xl) * 4)', height: 'calc(var(--control-xl) * 2)', padding: 'var(--space-4)', alignItems: 'start' },
  round: { ...base, height: 'var(--control-md)', padding: '0 var(--space-4)', borderRadius: 'var(--radius-full)' },
  card: { ...base, width: 'calc(var(--control-xl) * 4)', height: 'calc(var(--control-xl) * 2)', padding: 'var(--space-3)', alignItems: 'start', borderRadius: 'var(--radius-card)', cornerShape: 'squircle', background: 'color-mix(in srgb, var(--type-customer) 16%, transparent)', boxShadow: 'none' } as CSSProperties,
} satisfies Record<string, CSSProperties>

const host = (shape: keyof typeof SHAPES, state: LightState, way: LightWay, word: ReactNode) => (
  <span style={SHAPES[shape]}>
    {word}
    <Light state={state} way={way} />
  </span>
)

const all = (state: LightState, way: LightWay) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-6)', alignItems: 'center' }}>
    {host('field', state, way, 'Lunch plane')}
    {host('round', state, way, 'uploading 2 files')}
    {host('box', state, way, 'interviews.md')}
    {host('card', state, way, 'Office workers')}
  </div>
)

const panel = (way: LightWay) => (
  <div style={{ position: 'relative', width: 'calc(var(--control-xl) * 6)', height: 'calc(var(--control-xl) * 5)', padding: 'var(--space-4)', boxShadow: 'inset 0 0 0 var(--line-w) var(--line)', color: 'var(--fg-muted)' }}>
    the agent at work
    <Light state="work" way={way} wide />
  </div>
)

export default example({
  name: 'Light',
  place: 'feedback/loading',
  also: ['motion/loops'],
  file: 'src/ui/primitives/Light.tsx',
  note: 'the light of work (D-453, D-479): on the host’s own border, whatever its shape; `round` one stroke whose colours run into each other going round it, keeping to its corners; `strip` the bottom border, its colours flowing; ended, the border in green (fading) or red (staying); still under reduced motion',
  states: {
    'round, at work': () => all('work', 'round'),
    'round, it went well': () => all('well', 'round'),
    'round, it did not': () => all('ill', 'round'),
    'strip, at work': () => all('work', 'strip'),
    'strip, it went well': () => all('well', 'strip'),
    'strip, it did not': () => all('ill', 'strip'),
    'round a panel': () => panel('round'),
    'strip under a panel': () => panel('strip'),
  },
})
