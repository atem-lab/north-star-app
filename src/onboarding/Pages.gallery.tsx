import { useState } from 'react'
import { example } from '../gallery/example'
import { Fresh, NAMES, shown } from '../gallery/onboarding'
import { newsPages, welcomePages } from './words'
import { SAMPLE_RELEASES } from './releases.sample'
import type { Role } from './lessons'
import { Button } from '../ui/primitives/Button'
import { Pages, type PagesEnd } from './Pages'

// Played at the top right: close or done ends it, `show again` brings it back.
// `tab`: only that page of the lesson; `bundles`: those installed, whose words the lesson colours too.
function Shown({ kind, id = 'welcome', role = 'owner', tab, bundles }: { kind: 'welcome' | 'news' | 'lesson'; id?: string; role?: Role; tab?: string; bundles?: string[] }) {
  const [end, setEnd] = useState<PagesEnd | null>(null)
  if (end)
    return (
      <p style={{ color: 'var(--fg-dim)' }}>
        {end.how}
        {end.go ? ` · go: ${end.go}` : ''} · <Button link onClick={() => setEnd(null)}>show again</Button>
      </p>
    )
  const own = shown(id, { role }).pages.filter((p) => !tab || p.tab === tab)
  const pages = kind === 'news' ? newsPages(SAMPLE_RELEASES) : welcomePages(own, role, NAMES)
  return <Pages kind={kind} name={kind === 'lesson' ? 'planes and cards' : undefined} pages={pages} onEnd={setEnd} bundles={bundles} />
}

export default example({
  name: 'Pages',
  place: 'onboarding/welcome',
  file: 'src/onboarding/Pages.tsx',
  note: 'a lesson played at the top right, the page usable beside it: the welcome, every lesson, what’s new (D-315)',
  states: {
    welcome: { render: () => <Fresh><Shown kind="welcome" /></Fresh>, size: 'full' },
    'welcome: viewer': { render: () => <Fresh role="viewer"><Shown kind="welcome" role="viewer" /></Fresh>, size: 'full' },
    lesson: { render: () => <Fresh><Shown kind="lesson" id="focus-plane" /></Fresh>, size: 'full' },
    'a bundle’s word': { render: () => <Fresh><Shown kind="lesson" id="card-panel" tab="for" bundles={['founder']} /></Fresh>, size: 'full', note: 'Test an idea installed: its `segment` coloured, its meaning on hover (D-538 step 7)' },
    'second page': { render: () => <Fresh><Shown kind="welcome" /></Fresh>, setup: (c) => c.click('[data-coach] [data-tone="main"]'), size: 'full', note: 'next steps on' },
    'what’s new': { render: () => <Fresh><Shown kind="news" /></Fresh>, size: 'full', note: 'releases.sample.ts' },
  },
})
