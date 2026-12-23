import { example } from '../../../gallery/example'
import { PAZAR } from '../../../gallery/canvas'
import { CountList } from './CountList'
import type { Counted } from '../../../model/counts'

// Made-up counts over Pazar's cards: the menu opens at a point, as it does at the number pressed.
const problems = PAZAR.cards.filter((c) => c.type === 'problem')
const counted = (value: string, words: string, cards = problems): Counted => ({ value, words, n: cards.length, cards, rows: [], spec: { what: 'count', over: 'linked' } })
const AT = [80, 60] as const
const none = () => {}

export default example({
  name: 'CountList',
  place: 'overlays/menus',
  file: 'src/views/workspace/plane/CountList.tsx',
  note: 'a number a card counts, pressed (D-536): the cards behind it, a press opening one',
  states: {
    'linked cards': () => <CountList counted={counted(String(problems.length), 'problems')} at={AT} onPick={none} onRows={none} onClose={none} />,
    'a sum': () => <CountList counted={counted('€60K', 'worth')} at={AT} onPick={none} onRows={none} onClose={none} />,
    'none yet': () => <CountList counted={counted('0', 'open requests', [])} at={AT} onPick={none} onRows={none} onClose={none} />,
  },
})
