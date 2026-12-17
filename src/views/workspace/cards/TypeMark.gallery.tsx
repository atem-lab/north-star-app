import { example } from '../../../gallery/example'
import { showOwnTypes, typesInOrder } from '../../../model/cardTypes'
import { ownTypeDef } from '../../../model/ownTypes'
import { TypeMark } from './TypeMark'

const row = { display: 'flex', gap: 'var(--space-3)', alignItems: 'center', fontSize: 'var(--text-sm)' } as const
const own = [
  ownTypeDef({ id: 'ct-revenue', name: 'Revenue', tone: 'gold', icon: 'coin' }),
  ownTypeDef({ id: 'ct-risk', name: 'Risk', tone: 'fuchsia', icon: 'shield' }),
  ownTypeDef({ id: 'ct-partner', name: 'Partner', tone: 'lime' }),
]

export default example({
  name: 'TypeMark',
  place: 'canvas/cards',
  file: 'src/views/workspace/cards/TypeMark.tsx',
  note: 'a card type as a small card in its colour with its sign (D-499): each type’s square in the + menu; a card’s badge stays a word',
  states: {
    'the six': () => (
      <div style={row}>
        {typesInOrder().map((t) => (
          <TypeMark key={t.id} type={t.id} />
        ))}
      </div>
    ),
    'a workspace’s own, one with no sign picked (a star)': () => {
      showOwnTypes(own)
      return (
        <div style={row}>
          {own.map((t) => (
            <TypeMark key={t.id} type={t.id} />
          ))}
        </div>
      )
    },
  },
})
