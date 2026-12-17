import { example } from '../../../gallery/example'
import { screen } from '../../../gallery/screens'
import { P } from '../../../gallery/canvas'
import { withOwnType } from '../../../gallery/panels'
import { openPlace, usePlace } from '../places/placeStore'
import { NEW_TYPE, useCanvasView } from '../canvas/viewStore'
import { typesInOrder } from '../../../model/cardTypes'

// The window opened as the app opens it: `typesOpen` set (the `+`, a card's right-click, Settings).
const types = (id: string) => () => useCanvasView.setState({ typesOpen: id })

export default example({
  name: 'CardTypesDoor',
  place: 'canvas/cards',
  file: 'src/views/workspace/cardTypes/CardTypesDoor.tsx',
  note: 'the card types window\'s door (D-499): mounted with the workspace\'s screen, so it opens over the canvas, a focus or Talk, Tasks and Docs as the page (Settings opens it from anywhere); leaving the workspace shuts it',
  states: {
    'on the canvas, the pack’s first': screen({ only: [P.lunch], change: withOwnType, then: types(typesInOrder()[0].id) }),
    'the workspace’s own, to change': screen({ only: [P.lunch], change: withOwnType, then: types('ct-revenue') }),
    'a new type, named first': screen({ only: [P.lunch], change: withOwnType, then: types(NEW_TYPE) }),
    'over Talk as the page': screen({ only: [P.lunch], change: withOwnType, then: () => (openPlace('talk'), usePlace.setState({ page: true }), types('ct-revenue')()) }),
  },
})
