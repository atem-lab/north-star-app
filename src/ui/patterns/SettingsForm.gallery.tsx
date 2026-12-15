import { example } from '../../gallery/example'
import { Button } from '../primitives/Button'
import { Choice } from '../primitives/Choice'
import { CommitField } from '../primitives/CommitField'
import { Field } from '../primitives/Field'
import { Note, Row, Section } from './SettingsForm'

export default example({
  name: 'SettingsForm',
  place: 'forms/layout',
  file: 'src/ui/patterns/SettingsForm.tsx',
  note: 'every settings page’s parts (D-491): a group under a plain caps head, an aligned row (name and words left, the control right, a field filling it, buttons at the right edge), a note',
  states: {
    'a page: groups, rows, a note': () => (
      <div style={{ width: 640, display: 'grid', gap: 'var(--space-6)' }}>
        <Section label="general" count={4} note="Only owners change the name.">
          <Row label="name" hint="Shown to everyone in it.">
            <CommitField line empty="undo" label="Workspace name" value="Pazar" onSave={() => {}} />
          </Row>
          <Row label="theme" hint="This browser.">
            <Choice label="theme" bare boxed options={['dark', 'light', 'system'] as const} value="dark" onChange={() => {}} />
          </Row>
          <Row wide label="what we're building" hint="A field fills the column.">
            <Field label="what we're building" value="Pazar: one place for neighbourhood markets." onChange={() => {}} style={{ flex: 1 }} />
          </Row>
          <Row label="leave" hint="You can be invited back.">
            <Button tone="danger">leave</Button>
          </Row>
        </Section>
        <Section>
          <Row label="one group" hint="No head: the page's title names it.">
            <Button>do</Button>
          </Row>
        </Section>
        <Note tone="error">Couldn’t save: you’re offline.</Note>
      </div>
    ),
  },
})
