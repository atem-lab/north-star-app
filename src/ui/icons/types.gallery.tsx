import { example } from '../../gallery/example'
import { TYPE_ICONS } from '../../model/ownTypes'
import { TypeIcon } from './types'

const grid = { display: 'grid', gridTemplateColumns: 'repeat(6, var(--control-lg))', gap: 'var(--space-3)', color: 'var(--fg)' } as const
const cell = { display: 'grid', justifyItems: 'center', gap: 'var(--space-1)', fontSize: 'var(--text-xs)', color: 'var(--fg-dim)' } as const
const icon = { width: 'var(--space-6)', height: 'var(--space-6)', color: 'var(--fg)' } as const

export default example({
  name: 'TypeIcon',
  place: 'foundations/icons',
  file: 'src/ui/icons/types.tsx',
  note: 'a card type’s sign (D-499, in Çizgi since D-530): one drawn set in the catalog’s look, shown only on a type’s small card in the + menu; a type of one’s own picks one in its window',
  states: {
    'the whole set': () => (
      <div style={grid}>
        {TYPE_ICONS.map((k) => (
          <span key={k} style={cell}>
            <span style={icon}>
              <TypeIcon name={k} />
            </span>
            {k}
          </span>
        ))}
      </div>
    ),
    'one not in the set: a star': () => (
      <span style={icon}>
        <TypeIcon name="nothing" />
      </span>
    ),
  },
})
