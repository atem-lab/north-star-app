import { example } from '../../../gallery/example'
import { screen } from '../../../gallery/screens'
import { docTexts, P } from '../../../gallery/canvas'
import { threadMessages, withThreads } from '../../../gallery/panels'
import { openThread, startComment } from '../threads/Threads'
import { openPlace, usePlace, type Place } from './placeStore'

const open = (place: Place, page = false) => () => {
  threadMessages()
  docTexts()
  openPlace(place)
  usePlace.setState({ page })
}

export default example({
  name: 'Places',
  place: 'screens/places',
  file: 'src/views/workspace/places/Places.tsx',
  note: 'Talk, Tasks and Docs (D-412, docs/specs/shell.md): beside the canvas a column on the left ground, as the page the whole window (D-516): the column’s edge pushes the canvas off, its list stays where it was, what’s open stands beside it, its actions in the spine; back the same way',
  states: {
    'nothing open': screen({ only: [P.lunch, P.product, P.deck] }),
    'talk beside': screen({ only: [P.lunch, P.product], change: withThreads, then: open('talk') }),
    'a conversation in its place': screen({ only: [P.lunch, P.product], change: withThreads, then: () => (open('talk')(), openThread('t-pickup')) }),
    'a channel as the page': screen({ only: [P.lunch, P.product], change: withThreads, then: () => (open('talk', true)(), openThread('ch-general')) }),
    'a new channel': screen({ only: [P.lunch, P.product], change: withThreads, then: () => (open('talk')(), startComment({ on: 'channel', targetId: 'launch-week', planeId: 'talk', at: [0, 0] })) }),
    'talk as the page': screen({ only: [P.lunch, P.product], change: withThreads, then: () => (open('talk', true)(), openThread('t-pickup')) }),
    'tasks beside': screen({ only: [P.lunch, P.product, P.deck], then: open('tasks') }),
    'tasks as the page': screen({ only: [P.lunch, P.product, P.deck, P.days], then: open('tasks', true) }),
    'docs beside': screen({ only: [P.lunch, P.product, P.docs], then: open('docs') }),
    'docs as the page': screen({ only: [P.lunch, P.product, P.docs], then: open('docs', true) }),
  },
})
