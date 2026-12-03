import { useState } from 'react'
import { example } from '../../gallery/example'
import { part, type Part } from '../../state/part'
import { Soft } from '../primitives/Soft'
import { PartView } from './PartView'

// Made-up parts: one that comes after a moment, one that never does, one whose fetch fails.
const text = { Text: () => <p style={{ margin: 0 }}>The part is here: this is what its code draws.</p> }
const comes = () => part('gallery: comes', 'opened', () => new Promise<typeof text>((ok) => setTimeout(() => ok(text), 1200)))
const never = part('gallery: never', 'opened', () => new Promise<typeof text>(() => {}))
const fails = () => part('gallery: fails', 'opened', () => Promise.reject<typeof text>(new Error('gallery: a fetch that fails')))
const box = { width: 'calc(var(--control-xl) * 7)' }

// A part of this example's own, made when it is drawn (so its wait starts then) and kept while it is.
function Shown({ make, focus }: { make: () => Part<typeof text>; focus?: boolean }) {
  const [p] = useState(make)
  return (
    <div style={box}>
      <PartView of={p} wait={<Soft label="the part" lines={3} />} className={focus ? 'gallery-part' : undefined}>
        {(m) => <m.Text />}
      </PartView>
    </div>
  )
}

export default example({
  name: 'PartView',
  place: 'feedback/loading',
  file: 'src/ui/patterns/PartView.tsx',
  note: 'code that comes later, drawn (D-458): what stands there while it comes, what came (into focus when it was waited for), and a failed fetch, which stays and says so',
  states: {
    waiting: () => <Shown make={() => never} />,
    'comes into focus': () => <Shown make={comes} focus />,
    failed: () => <Shown make={fails} />,
  },
})
