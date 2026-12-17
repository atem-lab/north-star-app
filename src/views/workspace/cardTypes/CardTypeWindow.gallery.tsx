import { useState } from 'react'
import { example } from '../../../gallery/example'
import { ownTypes, typesInOrder } from '../../../model/cardTypes'
import { knowOwnType } from '../../../gallery/panels'
import { CardTypeWindow } from './CardTypeWindow'

// The window as it opens, on the pack's six and one of the workspace's own (D-502's Revenue); a type picked in its list.
function Open({ first }: { first: string }) {
  knowOwnType()
  const [current, setCurrent] = useState(first)
  return <CardTypeWindow pack={typesInOrder()} own={ownTypes()} current={current} onPick={setCurrent} onClose={() => {}} workspaceName="Pazar" />
}

export default example({
  name: 'CardTypeWindow',
  place: 'canvas/cards',
  file: 'src/views/workspace/cardTypes/CardTypeWindow.tsx',
  note: 'the card types window (D-499 phase 3, step 3.2, direction A "Workshop"): the types on the paper side, the one picked as aligned rows, a live card of it full, compact and far; to look at only, making and changing a type is step 3.3',
  states: {
    'a feature (the pack’s, fixed)': () => <Open first="feature" />,
    'a competitor (a list inside)': () => <Open first="competitor" />,
    'a package (holds cards)': () => <Open first="package" />,
    'the workspace’s own type': () => <Open first="ct-revenue" />,
  },
})
