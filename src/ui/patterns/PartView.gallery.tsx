import { useState, type CSSProperties } from 'react'
import { example } from '../../gallery/example'
import { allParts, part, type Part } from '../../state/part'
import { PartFailed, PartView, PartWait } from './PartView'

// Every parts file, so every part of the app is declared here (they hold only what to fetch, and fetch nothing).
import.meta.glob('/src/**/*.parts.ts', { eager: true })

// Made-up parts: one that comes after a moment, one that never does, one whose fetch fails.
const MINE = 'gallery: '
const soft = { waits: { as: 'soft', says: 'the part', lines: 3 }, fails: 'says' } as const
const text = { Text: () => <p style={{ margin: 0 }}>The part is here: this is what its code draws.</p> }
const comes = () => part(`${MINE}comes`, 'opened', () => new Promise<typeof text>((ok) => setTimeout(() => ok(text), 1200)), soft)
const never = part(`${MINE}never`, 'opened', () => new Promise<typeof text>(() => {}), soft)
const fails = () => part(`${MINE}fails`, 'opened', () => Promise.reject<typeof text>(new Error('gallery: a fetch that fails')), soft)
const box = { width: 'calc(var(--control-xl) * 7)' }

// A part of this example's own, made when it is drawn (so its wait starts then) and kept while it is.
function Shown({ make, focus }: { make: () => Part<typeof text>; focus?: boolean }) {
  const [p] = useState(make)
  return (
    <div style={box}>
      <PartView of={p} className={focus ? 'gallery-part' : undefined}>
        {(m) => <m.Text />}
      </PartView>
    </div>
  )
}

// ---- Every part of the app: when it comes, what stands there meanwhile, what a failed fetch shows.
const MOMENT = { after: 'right after the first screen', workspace: 'when a workspace opens', opened: 'when opened' } as const
const grid: CSSProperties = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 2fr) minmax(0, 2fr)', gap: 'var(--space-4) var(--space-6)', alignItems: 'start', width: 'calc(var(--control-xl) * 30)', maxWidth: '100%' }
const head: CSSProperties = { color: 'var(--fg-dim)', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', textTransform: 'uppercase' }
const words: CSSProperties = { margin: 0, color: 'var(--fg-muted)', fontSize: 'var(--text-sm)' }
const name: CSSProperties = { margin: 0, color: 'var(--fg)', fontSize: 'var(--text-sm)' }
const rule: CSSProperties = { gridColumn: '1 / -1', borderTop: '1px dashed var(--line)' }

function Waiting({ of }: { of: Part<unknown> }) {
  const w = of.shows.waits
  if (w.as === 'curtain') return <p style={words}>the curtain holds the whole page, its line saying “{w.says}”</p>
  if (w.as === 'nothing') return <p style={words}>nothing: the page shows without it meanwhile</p>
  if (w.as === 'caller') return <p style={words}>its caller shows it: {w.says}</p>
  return <PartWait of={of} />
}

function Failing({ of }: { of: Part<unknown> }) {
  const f = of.shows.fails
  if (f === 'says') return <PartFailed />
  if (f === 'throws') return <p style={words}>the page’s own error screen: “A new version is out. Reload to get it.” after a deploy, else “Something went wrong drawing this page.”</p>
  if (f === 'nothing') return <p style={words}>nothing: the page goes on without it</p>
  return <p style={words}>its caller shows it: {f.says}</p>
}

function EveryPart() {
  const parts = allParts().filter((p) => !p.name.startsWith(MINE))
  const order = ['after', 'workspace', 'opened']
  const sorted = [...parts].sort((a, b) => order.indexOf(a.moment) - order.indexOf(b.moment) || a.name.localeCompare(b.name))
  return (
    <div style={grid}>
      <span style={head}>part</span>
      <span style={head}>comes</span>
      <span style={head}>while it comes</span>
      <span style={head}>if its fetch fails</span>
      {sorted.map((p) => (
        <div key={p.name} style={{ display: 'contents' }}>
          <span style={rule} />
          <p style={name}>{p.name}</p>
          <p style={words}>{MOMENT[p.moment]}</p>
          <Waiting of={p} />
          <Failing of={p} />
        </div>
      ))}
    </div>
  )
}

export default example({
  name: 'PartView',
  place: 'feedback/loading',
  file: 'src/ui/patterns/PartView.tsx',
  note: 'code that comes later, drawn (D-458): what stands there while it comes and what a failed fetch shows are the part’s own, declared with it (*.parts.ts); “every part” lists them all, so a new part shows up here by itself',
  states: {
    'every part': { render: () => <EveryPart />, size: 'full', note: 'every part of the app (state/part.ts): when its code comes, what a person sees meanwhile, and when the fetch fails. Drawn live where the part draws it itself; in words where the curtain, the page or the caller shows it' },
    waiting: () => <Shown make={() => never} />,
    'comes into focus': () => <Shown make={comes} focus />,
    failed: () => <Shown make={fails} />,
  },
})
