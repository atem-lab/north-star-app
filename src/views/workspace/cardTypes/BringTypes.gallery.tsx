import { example } from '../../../gallery/example'
import { knowOwnType, RELEASE, REVENUE, SUPPLIER } from '../../../gallery/panels'
import { OWN_TYPES_MAX } from '../../../model/limits'
import { ownTypeDef, type CardTypeDoc } from '../../../model/ownTypes'
import { BringTypes, type Found } from './BringTypes'

// As wide as the window's body.
const page = { width: 'calc(640px * var(--ui))', padding: 'var(--space-5)' } as const
const OTHERS = [
  { id: 'bakery', name: 'Bakery Lenz' },
  { id: 'robots', name: 'Kitchen robots' },
]
const MANY = Array.from({ length: OWN_TYPES_MAX }, (_, i) => ({ id: `ct-t${i + 1}`, name: `Type ${i + 1}`, tone: 'sand' }) as CardTypeDoc)

function Page({ own = [REVENUE], mine = [], others = OTHERS, there = [SUPPLIER, RELEASE] }: { own?: CardTypeDoc[]; mine?: Found; others?: typeof OTHERS | null; there?: CardTypeDoc[] | Error | 'coming' }) {
  knowOwnType()
  const look = () => (there === 'coming' ? new Promise<never>(() => {}) : there instanceof Error ? Promise.reject(there) : Promise.resolve(there))
  return (
    <div style={page}>
      <BringTypes here={own.map(ownTypeDef)} mine={mine} workspaces={others} look={look} bring={() => Promise.resolve()} forget={() => {}} />
    </div>
  )
}
const from = (word: string) => async (c: { click: (s: string) => void; wait: (ms: number) => Promise<void> }) => {
  const at = ['my types', 'a workspace'].indexOf(word)
  c.click(`[aria-label="Where from"] > :nth-child(${at + 1})`)
  await c.wait(50)
}

export default example({
  name: 'BringTypes',
  place: 'canvas/cards',
  file: 'src/views/workspace/cardTypes/BringTypes.tsx',
  note: 'card types brought in (D-522), a page of the card types window: from the types a person kept, or from another workspace of theirs (a bundle\'s by what the workspace is for, D-530); ticked, then one button, one undo step; a type whose name is here already says so',
  states: {
    'my types': { render: () => <Page mine={[SUPPLIER, RELEASE]} />, note: 'each can be taken out of the library' },
    'my types, one of their names here already': () => <Page mine={[SUPPLIER, RELEASE]} own={[REVENUE, RELEASE]} />,
    'my types, none kept': () => <Page />,
    'my types, not read': () => <Page mine={new Error('refused')} />,
    'another workspace': { render: () => <Page />, setup: from('a workspace') },
    'another workspace, its types coming': { render: () => <Page there="coming" />, setup: from('a workspace') },
    'a workspace, the list of them coming': { render: () => <Page others={null} />, setup: from('a workspace') },
    'another workspace, not read': { render: () => <Page there={new Error('refused')} />, setup: from('a workspace') },
    'another workspace, with no types': { render: () => <Page there={[]} />, setup: from('a workspace') },
    'in no other workspace': { render: () => <Page others={[]} />, setup: from('a workspace') },
    'as many as a workspace may hold': () => <Page own={MANY} />,
  },
})
