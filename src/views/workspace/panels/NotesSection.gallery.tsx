import { useState } from 'react'
import { example } from '../../../gallery/example'
import { SidePanel } from '../../../ui/patterns/SidePanel'
import { none } from '../../../gallery/samples'
import { NotesSection } from './NotesSection'

function Demo({ start, editor = true }: { start?: string; editor?: boolean }) {
  const [notes, setNotes] = useState(start)
  return (
    <SidePanel kind="task" title="Call the office park" label="task" onClose={none}>
      <NotesSection value={notes} placeholder="What it takes, what done looks like." max={20000} editor={editor} onSave={setNotes} />
    </SidePanel>
  )
}

export default example({
  name: 'NotesSection',
  place: 'panels/cards',
  also: ['panels/tasks'],
  file: 'src/views/workspace/panels/NotesSection.tsx',
  note: 'a panel’s notes (D-361): a card’s and a task’s; kept as typed, Enter a new line',
  states: {
    'empty: `+ note` in the Add row': { size: 'full', render: () => <Demo /> },
    written: { size: 'full', render: () => <Demo start={'Talked to three cooks.\nTwo would pay for it.'} /> },
    'read only': { size: 'full', render: () => <Demo start="Only editors change it." editor={false} /> },
  },
})
