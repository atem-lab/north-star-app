import { example } from '../../../gallery/example'
import { onCanvas, P } from '../../../gallery/canvas'

export default example({
  name: 'Table',
  place: 'canvas/pieces',
  file: 'src/views/workspace/table/Table.tsx',
  note: 'features with their fields and a number column (D-209)',
  states: {
    'on the canvas': onCanvas({ only: [P.table] }),
    'in focus': onCanvas({ only: [P.table], focus: P.table }),
    // D-508: a cell of its own column picked: the bar a matrix's cell has, under it.
    'in focus, a cell picked: its bar': {
      ...onCanvas({ only: [P.table], focus: P.table }),
      setup: async ({ click, wait }) => {
        await wait(1500)
        click('button[data-cell][data-kind="number"]')
      },
    },
    unframed: onCanvas({ only: [P.table], open: [P.table] }),
    'edit mode': onCanvas({ only: [P.table], edit: [P.table], selected: P.table }),
  },
})
