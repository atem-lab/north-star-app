import { example } from '../../../gallery/example'
import { onCanvas, type OnCanvas } from '../../../gallery/canvas'
import type { CardTypeDoc } from '../../../model/ownTypes'
import { CardTypesSettings } from './CardTypesSettings'
import { OWN_TYPES_MAX } from '../../../model/limits'

// As wide as a Settings page.
const page = { width: 'calc(640px * var(--ui))', padding: 'var(--space-5)' } as const
const OWN: CardTypeDoc[] = [
  { id: 'ct-revenue', name: 'Revenue', tone: 'gold', icon: 'coin', meaning: 'Where the money comes from.' } as CardTypeDoc,
  { id: 'ct-partner', name: 'Partner', tone: 'lime', icon: 'people' } as CardTypeDoc,
]
const withOwn: OnCanvas = { change: (ws) => ({ ...ws, cardTypes: OWN }) }
// As many as a workspace may hold of its own: `+ new type` can't be pressed and says why.
const FULL = Array.from({ length: OWN_TYPES_MAX }, (_, i) => ({ id: `ct-t${i + 1}`, name: `Type ${i + 1}`, tone: 'sand', icon: 'star' }) as CardTypeDoc)
const withFull: OnCanvas = { change: (ws) => ({ ...ws, cardTypes: FULL }) }

export default example({
  name: 'Card types in Settings',
  place: 'overlays/settings',
  file: 'src/views/workspace/cardTypes/CardTypesSettings.tsx',
  note: 'Settings → workspace → card types (D-499): every type a card here can be, the Founder pack then the workspace’s own, each with its sign, what it’s for and its cards; `open` (or `edit` for an own one) shows it in the card types window over Settings',
  states: {
    'none made yet, an editor': { ...onCanvas(), render: () => <div style={page}><CardTypesSettings editor /></div>, note: '`+ new type` opens the window naming one' },
    'two made, an editor': { ...onCanvas(withOwn), render: () => <div style={page}><CardTypesSettings editor /></div> },
    'two made, a viewer': { ...onCanvas(withOwn), render: () => <div style={page}><CardTypesSettings editor={false} /></div>, note: 'every row `open`, nothing to make' },
    'as many as it may hold, an editor': { ...onCanvas(withFull), render: () => <div style={page}><CardTypesSettings editor /></div>, note: '`+ new type` off, the row says why' },
    'none made, a viewer': { ...onCanvas(), render: () => <div style={page}><CardTypesSettings editor={false} /></div>, note: 'the empty group says who can make one' },
  },
})
