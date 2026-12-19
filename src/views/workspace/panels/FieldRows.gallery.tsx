import { useState } from 'react'
import { example } from '../../../gallery/example'
import { none } from '../../../gallery/samples'
import { SidePanel } from '../../../ui/patterns/SidePanel'
import { Choice } from '../../../ui/primitives/Choice'
import { CommitField } from '../../../ui/primitives/CommitField'
import { FieldRows } from './FieldRows'

const LEVELS = ['high', 'medium', 'low'] as const

function Demo({ start = {}, editor = true }: { start?: Record<string, string>; editor?: boolean }) {
  const [v, setV] = useState<Record<string, string | undefined>>(start)
  const set = (key: string) => (to?: string) => setV((was) => ({ ...was, [key]: to || undefined }))
  const pick = (key: string) => ({ key, word: key, has: !!v[key], value: () => <Choice bare clearable options={LEVELS} value={v[key] as (typeof LEVELS)[number]} disabled={!editor} label={key} onChange={set(key)} /> })
  return (
    <SidePanel kind="feature" tone="var(--type-feature)" title="Order by nine the night before" label="feature" onClose={none}>
      <FieldRows
        name="plan"
        editor={editor}
        rows={[
          pick('impact'),
          pick('effort'),
          { key: 'price', word: 'price', has: !!v.price, value: (fresh) => <CommitField quiet size="sm" line autoFocus={fresh} label="price" value={v.price ?? ''} readOnly={!editor} onSave={set('price')} /> },
        ]}
      />
    </SidePanel>
  )
}

export default example({
  name: 'FieldRows',
  place: 'panels/cards',
  file: 'src/views/workspace/panels/FieldRows.tsx',
  note: 'a card’s fields (D-516): a row for each that holds something, the rest `+ word` in the Add row',
  states: {
    'some filled': { size: 'full', render: () => <Demo start={{ impact: 'high', price: '€9 a day' }} /> },
    'none filled': { size: 'full', render: () => <Demo /> },
    'read only': { size: 'full', render: () => <Demo start={{ impact: 'high' }} editor={false} /> },
  },
})
