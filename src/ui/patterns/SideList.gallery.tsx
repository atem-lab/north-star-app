import { useState } from 'react'
import { example } from '../../gallery/example'
import { CountBadge } from '../primitives/CountBadge'
import { SideList } from './SideList'
import { SideNote } from './SideNote'
import { Window } from './Window'

function Demo({ start }: { start: string }) {
  const [on, setOn] = useState(start)
  return (
    <SideList
      label="Settings"
      current={on}
      onPick={setOn}
      groups={[
        { name: 'you', items: [{ id: 'account', label: 'account' }, { id: 'display', label: 'display' }, { id: 'agent', label: 'the agent' }] },
        { name: 'workspace', aside: 'Pazar', items: [{ id: 'general', label: 'general' }, { id: 'people', label: 'people', extra: <CountBadge count={2} tone="cyan" placement="inline" /> }] },
      ]}
    />
  )
}

// On paper, in a window's side head (D-491): Settings' menu, a note where something is worth a glance.
function OnPaper() {
  const [on, setOn] = useState('display')
  return (
    <Window
      title="Settings"
      head="side"
      modal={false}
      portal={false}
      style={{ width: 'var(--size-xl)', height: 'var(--size-xl)' }}
      nav={
        <SideList
          label="Settings"
          on="paper"
          current={on}
          onPick={setOn}
          groups={[
            { name: 'you', items: [{ id: 'account', label: 'account', note: 'Sam Kaya' }, { id: 'display', label: 'display' }, { id: 'agent', label: 'the agent' }] },
            {
              name: 'Pazar',
              items: [
                { id: 'general', label: 'general' },
                { id: 'people', label: 'people', note: <SideNote waits>1 asking to join</SideNote> },
                { id: 'key', label: 'agent key', note: <SideNote waits>no key yet</SideNote> },
                { id: 'export', label: 'export' },
              ],
            },
          ]}
        />
      }
    >
      <p style={{ margin: 0 }}>{on}</p>
    </Window>
  )
}

export default example({
  name: 'SideList',
  place: 'overlays/settings',
  file: 'src/ui/patterns/SideList.tsx',
  note: "a page's side list (D-404): the backoffice's menu (D-434) on the ground, Settings' on paper in the window's side head (D-491); a row of tabs on a narrow screen",
  states: { 'on a page': () => <Demo start="account" />, 'a badge, a group named': () => <Demo start="people" />, 'on paper, notes': { render: () => <OnPaper />, size: 'full' } },
})
