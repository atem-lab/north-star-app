import { example } from '../../../gallery/example'
import { HEADACHE, knowOwnType, PROJECT, RELEASE, REVENUE, SEGMENT, SUBSTITUTE, SUPPLIER } from '../../../gallery/panels'
import { showOwnTypes } from '../../../model/cardTypes'
import { ownTypeDef, type CardTypeDoc } from '../../../model/ownTypes'
import { TypeSample } from './TypeSample'

const LINKED: CardTypeDoc = { ...REVENUE, links: [{ to: 'idea', kind: 'relates', must: true }] }
// The types known as the open preview makes them known.
const Shown = ({ type }: { type: CardTypeDoc }) => {
  knowOwnType()
  showOwnTypes([type].map(ownTypeDef))
  return <TypeSample type={type} />
}

export default example({
  name: 'TypeSample',
  place: 'canvas/cards',
  file: 'src/views/workspace/cards/TypeSample.tsx',
  note: 'a card type the agent proposes, as it would be (card-types.md §7.2): the real card of it on made-up values, its fields with their kinds, what it links to and holds; in the preview, under the change’s line',
  states: {
    'fields and a link every one needs': () => <Shown type={LINKED} />,
    'a list inside': () => <Shown type={SUPPLIER} />,
    'holds cards': () => <Shown type={RELEASE} />,
    'has a plan': () => <Shown type={PROJECT} />,
    'like a customer: others are for it': () => <Shown type={SEGMENT} />,
    'like a problem, tested': () => <Shown type={HEADACHE} />,
    'like a competitor, its features listed': () => <Shown type={SUBSTITUTE} />,
  },
})
