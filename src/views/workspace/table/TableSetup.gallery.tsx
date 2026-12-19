import { example } from '../../../gallery/example'
import { onCanvas, P } from '../../../gallery/canvas'
import { DEALS_TABLE } from '../../../gallery/panels'
import { TABLE_TABS } from './Table'
import { openSetup } from '../canvas/setupStore'

export default example({
  name: 'Table setup',
  place: 'panels/setups',
  also: ['forms/layout'],
  file: 'src/views/workspace/table/TableSetup.tsx',
  note: 'a table’s `[setup]` in focus: rows (rules), columns, view',
  states: {
    ...Object.fromEntries(TABLE_TABS.map((tab) => [tab, onCanvas({ only: [P.table], focus: P.table, then: () => openSetup(P.table, tab) })])),
    // D-499 phase 8: the fields of a workspace's own type, under the card's.
    'columns, a made type’s': onCanvas({ only: [P.table], focus: P.table, change: DEALS_TABLE, then: () => openSetup(P.table, 'cols') }),
  },
})
