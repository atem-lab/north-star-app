import { example } from '../../../gallery/example'
import { screen } from '../../../gallery/screens'
import { P } from '../../../gallery/canvas'
import { withOwnType } from '../../../gallery/panels'
import { USES_PAGE, useCanvasView } from '../canvas/viewStore'

export default example({
  name: 'UsesLive',
  place: 'canvas/cards',
  file: 'src/views/workspace/cardTypes/UsesLive.tsx',
  note: 'what the workspace is for (D-530), in the card types window as the app opens it: its use cases from its doc, ticked on Firebase in memory',
  states: {
    'in the window, over the canvas': screen({ only: [P.lunch], change: withOwnType, then: () => useCanvasView.setState({ typesOpen: USES_PAGE }) }),
  },
})
