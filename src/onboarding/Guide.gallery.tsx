import { useState } from 'react'
import { example } from '../gallery/example'
import { Fresh, none } from '../gallery/onboarding'
import { LESSONS, type Role } from './lessons'
import { Button } from '../ui/primitives/Button'
import { Guide } from './Guide'

function Open({ role = 'owner' }: { role?: Role | null }) {
  const [open, setOpen] = useState(true)
  if (!open)
    return (
      <Button link onClick={() => setOpen(true)}>
        show again
      </Button>
    )
  return <Guide role={role} onClose={() => setOpen(false)} onPlay={none} />
}

// Half the lessons seen, three armed (new in their areas).
const ids = LESSONS.map((l) => l.id)
const SOME = { seen: Object.fromEntries(ids.filter((_, i) => i % 2 === 0).map((id) => [id, 1])), armed: ids.filter((_, i) => i % 2 === 1).slice(0, 3) }
const ALL = { seen: Object.fromEntries(ids.map((id) => [id, 1])), armed: [] }

export default example({
  name: 'Guide',
  place: 'onboarding/guides',
  file: 'src/onboarding/Guide.tsx',
  note: 'the `?` guide as a book: start here, each area, every shortcut; a note’s card plays it at the top right (D-315)',
  states: {
    'nothing seen': () => <Fresh><Open /></Fresh>,
    'some seen, some new': () => <Fresh progress={SOME}><Open /></Fresh>,
    'all seen': () => <Fresh progress={ALL}><Open /></Fresh>,
    viewer: () => <Fresh role="viewer"><Open role="viewer" /></Fresh>,
    'an area': { render: () => <Fresh progress={SOME}><Open /></Fresh>, setup: (c) => c.click('[data-coach] nav > div:nth-child(2) li:first-child button'), note: 'its notes as cards' },
    typed: { render: () => <Fresh><Open /></Fresh>, setup: async (c) => { await c.wait(300); c.type('deck', '[data-coach] input') } },
  },
})
