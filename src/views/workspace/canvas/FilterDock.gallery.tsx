import { example } from '../../../gallery/example'
import { onCanvas, P } from '../../../gallery/canvas'
import { press } from '../../../gallery/docks'
import { withDeals, withPlanned } from '../../../gallery/panels'

const OPEN = 'button[title="what this plane shows"]'

export default example({
  name: 'Plane filter',
  place: 'hud/docks',
  also: ['forms/filters'],
  file: 'src/views/workspace/canvas/FilterDock.tsx',
  note: 'a plane’s `[filter]`: SHOW FOR TAG REGION LINKS as columns of tick rows (D-364), only while the focus is open (D-233, D-308)',
  states: {
    closed: onCanvas({ only: [P.lunch], focus: P.lunch }),
    open: onCanvas({ only: [P.lunch], focus: P.lunch, then: () => press(OPEN) }),
    // Ideas unticked: the ideas go, SHOW's count turns magenta.
    'ideas hidden': onCanvas({
      only: [P.lunch],
      focus: P.lunch,
      then: async () => {
        await press(OPEN)
        await press('[data-learn="filter-strip"] [data-key="idea"]')
      },
    }),
    // A made type's choices, a column each (D-499 phase 8); picking `first call` leaves the deals at it, the rest as they were.
    'a made type’s choices': onCanvas({
      only: [P.lunch],
      focus: P.lunch,
      change: withDeals,
      then: async () => {
        await press(OPEN)
        await press('[data-learn="filter-strip"] [data-key="first call"]')
      },
    }),
    // A made type others are for, beside the customers (D-523): the cards for the night shift left.
    'for one of a made type': onCanvas({
      only: [P.product],
      focus: P.product,
      change: withPlanned,
      then: async () => {
        await press(OPEN)
        await press('[data-learn="filter-strip"] [data-key="o-night"]')
      },
    }),
    'with links': onCanvas({ only: [P.product], focus: P.product, then: () => press(OPEN) }),
  },
})
