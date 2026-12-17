import { example } from '../../../gallery/example'
import { PAZAR } from '../../../gallery/canvas'
import { RetypeWindow } from './RetypeWindow'

// On Pazar's own cards: a problem with three pieces of evidence, an idea, a competitor with features listed.
const open = (id: string, picked?: string) => () => {
  const card = PAZAR.cards.find((c) => c.id === id)!
  return <RetypeWindow card={card} ws={PAZAR} picked={picked} onGo={() => {}} onClose={() => {}} />
}

export default example({
  name: 'RetypeWindow',
  place: 'canvas/cards',
  file: 'src/views/workspace/panels/RetypeWindow.tsx',
  note: "a card given another type, asked first (D-499 step 3.5): the types it can become, and for the one picked what carries over, what goes into its notes and where its evidence goes, or why it can't yet",
  states: {
    'as it opens: nothing picked': open('r-greasy'),
    'a problem made a customer: its status and evidence go with it': open('r-greasy', 'customer'),
    'a problem made a feature: its status and evidence go into its notes': open('r-greasy', 'feature'),
    "a competitor with features: it can't yet": open(PAZAR.cards.find((c) => c.type === 'competitor' && PAZAR.competitorFeatures.some((f) => f.competitorId === c.id))?.id ?? '', 'idea'),
  },
})
