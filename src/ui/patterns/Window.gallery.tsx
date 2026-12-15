import { useState } from 'react'
import { example } from '../../gallery/example'
import { Button } from '../primitives/Button'
import { SideList } from './SideList'
import { SideNote } from './SideNote'
import { Window } from './Window'

// Opens on its own; closed (Escape, the scrim, `[×] esc`), a button brings it back.
function Shown({ children, ...props }: Omit<Parameters<typeof Window>[0], 'onClose' | 'children'> & { children: React.ReactNode }) {
  const [open, setOpen] = useState(true)
  if (!open)
    return (
      <Button tone="primary" onClick={() => setOpen(true)}>
        open the window
      </Button>
    )
  return (
    <Window {...props} onClose={() => setOpen(false)}>
      {children}
    </Window>
  )
}

const words = <p style={{ margin: 0 }}>What's stuck to it goes with it. Escape, a press outside or × closes this.</p>
const answers = (
  <>
    <Button>cancel</Button>
    <Button tone="primary">move</Button>
  </>
)
const bare = <div style={{ padding: 'var(--space-6)', width: 'var(--size-lg)' }}>{words}</div>

export default example({
  name: 'Window',
  place: 'overlays/dialogs',
  file: 'src/ui/patterns/Window.tsx',
  note: 'the one window (D-326): role=dialog, focus in and back, Escape, the scrim; its anatomy (D-482): a paper head with what it is about over its title and the close, the body, the answers at the foot; red for a question before something that can’t be undone',
  states: {
    'a titled window: head, body, foot': () => (
      <Shown title="Move it to another canvas?" context="01 Lunch" foot={answers} style={{ width: 'var(--size-lg)' }}>
        {words}
      </Shown>
    ),
    'danger: the head red': () => (
      <Shown title="Delete Pazar?" context="Pazar" tone="danger" foot={<><Button tone="main">cancel</Button><Button tone="hazard">delete</Button></>} style={{ width: 'var(--size-lg)' }}>
        <p style={{ margin: 0, color: 'var(--fg)' }}>Everything in it goes, for everyone in it.</p>
      </Shown>
    ),
    'a foot with an aside (a wizard’s back)': () => (
      <Shown title="A new matrix" context="Matrix" aside={<Button>back</Button>} foot={answers} style={{ width: 'var(--size-xl)' }}>
        {words}
      </Shown>
    ),
    'the head down the side, with pages': {
      render: () => (
        <Shown
          title="Settings"
          head="side"
          nav={
            <SideList
              label="Settings"
              on="paper"
              current="display"
              onPick={() => {}}
              groups={[
                { name: 'you', items: [{ id: 'account', label: 'account', note: 'Sam Kaya' }, { id: 'display', label: 'display' }] },
                { name: 'Pazar', items: [{ id: 'people', label: 'people', note: <SideNote waits>1 asking to join</SideNote> }] },
              ]}
            />
          }
          style={{ width: 'var(--size-xl)', height: 'var(--size-lg)' }}
        >
          {words}
        </Shown>
      ),
      note: '`head="side"` (D-491): the paper a column down the left, the title on top and what the window moves between under it; the close in the body’s corner',
    },
    'bare, a caller’s own frame (a lesson)': () => (
      <Shown label="A window" close>
        {bare}
      </Shown>
    ),
    'not modal, in place': () => (
      <div style={{ position: 'relative', width: 'var(--size-xl)', height: 'var(--size-lg)', border: 'var(--line-w) dashed var(--line)' }}>
        <Shown title="Share it with everyone?" context="only you see it" modal={false} portal={false} foot={answers} style={{ position: 'absolute', left: 'var(--space-6)', top: 'var(--space-6)', width: 'var(--size-lg)' }}>
          {words}
        </Shown>
      </div>
    ),
  },
})
