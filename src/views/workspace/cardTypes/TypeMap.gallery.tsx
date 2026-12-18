import { useMemo, useState } from 'react'
import { example } from '../../../gallery/example'
import { inFlow, showOwnTypes, typesInOrder } from '../../../model/cardTypes'
import { ownTypeDef, OWN_TONES, type CardTypeDoc, type StoredLink } from '../../../model/ownTypes'
import { OWN_TYPES_MAX } from '../../../model/limits'
import { TypeMap } from './TypeMap'

const type = (id: string, name: string, tone: string, links: StoredLink[] = []): CardTypeDoc => ({ id, name, tone, links })
const PAZAR = [
  type('ct-case', 'Business case', 'lime', [{ to: 'idea', kind: 'for', must: true }, { to: 'ct-partner', kind: 'depends-on' }]),
  type('ct-partner', 'Partner', 'gold'),
  type('ct-goal', 'Goal', 'fuchsia'),
]
// As many types as a workspace may hold, each linked to a few.
const MANY = Array.from({ length: OWN_TYPES_MAX }, (_, i) =>
  type(`ct-t${i}`, `Type number ${i + 1}`, OWN_TONES[i % OWN_TONES.length], i % 3 ? [{ to: 'idea', kind: 'relates' }, { to: `ct-t${i - 1}`, kind: 'depends-on' }] : []),
)

// Links changed on a made-up store: what each step says of a link is kept, as the app's op does.
function Mapped({ start, read }: { start: CardTypeDoc[]; read?: boolean }) {
  const [docs, setDocs] = useState(start)
  const types = useMemo(() => {
    const own = docs.map(ownTypeDef)
    showOwnTypes(own)
    return [...typesInOrder(), ...inFlow(own)]
  }, [docs])
  return (
    <div style={{ width: 'calc(0.7 * var(--modal-w))' }}>
      <TypeMap
        types={types}
        change={
          read
            ? undefined
            : (id, { set = [], drop = [] }) =>
                setDocs((all) =>
                  all.map((d) => {
                    if (d.id !== id) return d
                    const links = new Map((d.links ?? []).filter((l) => !drop.includes(l.to)).map((l) => [l.to, l]))
                    for (const { there, ...s } of set) links.set(s.to, { ...(links.get(s.to) ?? { to: s.to, kind: 'relates' }), ...s, ...(there === undefined ? {} : { there: there ?? undefined }) } as StoredLink)
                    return { ...d, links: [...links.values()] }
                  }),
                )
        }
      />
    </div>
  )
}

export default example({
  name: 'TypeMap',
  place: 'canvas/cards',
  file: 'src/views/workspace/cardTypes/TypeMap.tsx',
  note: 'how the types link (D-517): every type a block in its colour, every link a line with its word, solid when a card needs it; it places itself. Drag from a type of the workspace’s own to another to link them, or pick one under the map; press a word to change that link',
  states: {
    'the pack and three of the workspace’s own': () => <Mapped start={PAZAR} />,
    'a viewer, read only': () => <Mapped start={PAZAR} read />,
    'the pack alone, none to link yet': () => <Mapped start={[]} />,
    'as many types as a workspace may hold': () => <Mapped start={MANY} />,
  },
})
