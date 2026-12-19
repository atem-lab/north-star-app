import { example } from '../../../gallery/example'
import { screen } from '../../../gallery/screens'
import { P } from '../../../gallery/canvas'
import { withOwnType } from '../../../gallery/panels'
import { BRING_TYPES, useCanvasView } from '../canvas/viewStore'

export default example({
  name: 'BringTypesLive',
  place: 'canvas/cards',
  file: 'src/views/workspace/cardTypes/BringTypesLive.tsx',
  note: 'the page that brings card types in (D-522), in the card types window as the app opens it: the library and the other workspaces read from Firebase in memory',
  states: {
    'in the window, over the canvas': screen({ only: [P.lunch], change: withOwnType, then: () => useCanvasView.setState({ typesOpen: BRING_TYPES }) }),
  },
})
