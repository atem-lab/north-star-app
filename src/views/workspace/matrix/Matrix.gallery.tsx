import { example } from '../../../gallery/example'
import { onCanvas, P } from '../../../gallery/canvas'
import { DEALS_MATRIX } from '../../../gallery/panels'

export default example({
  name: 'Matrix',
  place: 'canvas/pieces',
  file: 'src/views/workspace/matrix/Matrix.tsx',
  note: 'features × competitors on a scale, `—` and `~ ?` (D-204, D-136)',
  states: {
    'on the canvas': onCanvas({ only: [P.matrix] }),
    'in focus': onCanvas({ only: [P.matrix], focus: P.matrix }),
    unframed: onCanvas({ only: [P.matrix], open: [P.matrix], note: 'laid on the canvas at its own size (D-228)' }),
    'edit mode': onCanvas({ only: [P.matrix], edit: [P.matrix], selected: P.matrix }),
    'beside its plane': onCanvas({ only: [P.product, P.matrix] }),
    'a made type’s cards, one unfolded into its list': onCanvas({ only: [P.matrix], focus: P.matrix, change: DEALS_MATRIX, note: 'the deals down the side, each need a row of its own (D-499 phase 8)' }),
    'in focus, its cells still coming': onCanvas({ only: [P.matrix], focus: P.matrix, filling: true, note: 'the workspace’s fill not here yet: each cell soft until it is (D-466)' }),
  },
})
