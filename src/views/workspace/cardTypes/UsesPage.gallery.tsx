import { example } from '../../../gallery/example'
import { FOUNDER_PACK } from '../../../model/packs/founder'
import { PACK_TYPES } from '../../../model/packs/more'
import { ownTypeDef } from '../../../model/ownTypes'
import type { UseId } from '../../../model/shapes'
import { UsesPage } from './UsesPage'

const sales = PACK_TYPES.sales.map(ownTypeDef)
const made = ownTypeDef({ id: 'ct-supplier', name: 'Supplier', tone: 'gold', icon: 'truck' })
const counts = new Map([['customer', 4], ['problem', 7], ['idea', 3], ['ct-account', 2]])
const page = (uses: UseId[], types = [...FOUNDER_PACK, ...sales, made], o: { stays?: { name: string; cards: number }[]; viewer?: boolean } = {}) => (
  <div style={{ width: 'var(--size-xl)' }}>
    <UsesPage uses={uses} types={types} cards={counts} stays={o.stays} change={o.viewer ? undefined : () => {}} />
  </div>
)

export default example({
  name: 'UsesPage',
  place: 'canvas/cards',
  file: 'src/views/workspace/cardTypes/UsesPage.tsx',
  note: 'what a workspace is for (D-530), the card types window’s first page: its use cases ticked, several at once, each bringing a bundle of card types; under them what it has now, by bundle',
  states: {
    'testing an idea and selling': () => page(['idea', 'sell']),
    'only selling: the six gone but those with cards': () => page(['sell'], [...FOUNDER_PACK.filter((t) => counts.has(t.id)), ...sales, made]),
    'selling unticked: a type with cards stays, said': () => page([], [...FOUNDER_PACK.filter((t) => counts.has(t.id)), sales[0], made], { stays: [{ name: 'Account', cards: 2 }] }),
    'nothing ticked, no types yet': () => page([], []),
    'a viewer reads it': () => page(['idea', 'sell'], undefined, { viewer: true }),
  },
})
