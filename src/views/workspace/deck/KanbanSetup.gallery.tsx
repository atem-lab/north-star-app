import { example } from '../../../gallery/example'
import { onCanvas, P } from '../../../gallery/canvas'
import { dealsIn } from '../../../gallery/panels'
import { emptyKanban } from '../../../data/tasks'
import { KANBAN_TABS } from './Kanban'
import { openSetup } from '../canvas/setupStore'

export default example({
  name: 'Deck setup',
  place: 'panels/setups',
  also: ['forms/layout'],
  file: 'src/views/workspace/deck/KanbanSetup.tsx',
  note: 'a deck’s `[setup]` in focus: what it holds, its cards, columns, boxes',
  states: {
    ...Object.fromEntries(KANBAN_TABS.map((tab) => [tab, onCanvas({ only: [P.deck], focus: P.deck, then: () => openSetup(P.deck, tab) })])),
    // D-499 phase 8: the choices of a workspace's own type, after every card's fields; rows only from the same type's.
    'columns, a made type’s': onCanvas({
      only: [P.deck],
      focus: P.deck,
      change: (ws) => ({ ...dealsIn(P.deck, { kanban: { ...emptyKanban(), holds: 'cards', colField: 'ct-deal:stage', rowField: 'ct-deal:size', source: { rules: [{ field: 'type', values: ['ct-deal'] }], items: [] } } })(ws), tasks: [] }),
      then: () => openSetup(P.deck, 'cols'),
    }),
  },
})
