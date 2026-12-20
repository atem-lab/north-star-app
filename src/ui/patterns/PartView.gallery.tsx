import { useState, type CSSProperties, type ReactNode } from 'react'
import { example, type GalleryCtx } from '../../gallery/example'
import { PAZAR } from '../../gallery/canvas'
import { none } from '../../gallery/samples'
import { screen } from '../../gallery/screens'
import { usePlace } from '../../views/workspace/places/placeStore'
import { DOC_TEXTS } from '../../demo/fixtures/o12'
import { Crash } from '../../app/Crash'
import { backofficePage, workspacePage, workspacesPage } from '../../app/app.parts'
import { allParts, holdPart, part, type Part } from '../../state/part'
import { NOT_FETCHED } from '../../state/reload'
import { useWork, type Job } from '../../state/work'
import { DocReaderView } from '../../views/workspace/documents/DocReader'
import { Curtain } from './Curtain'
import { PartFailed, PartView, PartWait } from './PartView'
import { SettingsButton } from './SettingsButton'
import { Toast } from './Toast'

// Every parts file, so every part of the app is declared here (they hold only what to fetch, and fetch nothing).
import.meta.glob('/src/**/*.parts.ts', { eager: true })

// Made-up parts: one that comes after a moment, one that never does, one whose fetch fails.
const MINE = 'gallery: '
const soft = { waits: { as: 'soft', says: 'the part', lines: 3 }, fails: 'says' } as const
const text = { Text: () => <p style={{ margin: 0 }}>The part is here: this is what its code draws.</p> }
const comes = () => part(`${MINE}comes`, 'opened', () => new Promise<typeof text>((ok) => setTimeout(() => ok(text), 1200)), soft)
const never = part(`${MINE}never`, 'opened', () => new Promise<typeof text>(() => {}), soft)
const fails = () => part(`${MINE}fails`, 'opened', () => Promise.reject<typeof text>(new Error('gallery: a fetch that fails')), soft)
const box = { width: 'calc(var(--control-xl) * 7)' }

// A part of this example's own, made when it is drawn (so its wait starts then) and kept while it is.
function Shown({ make, focus }: { make: () => Part<typeof text>; focus?: boolean }) {
  const [p] = useState(make)
  return (
    <div style={box}>
      <PartView of={p} className={focus ? 'gallery-part' : undefined}>
        {(m) => <m.Text />}
      </PartView>
    </div>
  )
}

// ---- The real places, with their part held back (state/part.ts `holdPart`, dev only): what a person sees while the
// code comes, and when its fetch fails.
function Held({ name, how, children }: { name: string; how: 'waiting' | 'failed'; children: ReactNode }) {
  // Before anything under it asks for the part.
  useState(() => holdPart(name, how))
  return <>{children}</>
}

// Settings, opened on the agent's page.
const openAgentPage = async (c: GalleryCtx) => {
  c.click('[aria-label^="Account"]')
  await c.wait(60)
  ;[...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] nav button')].find((x) => x.textContent?.trim() === 'the agent')?.click()
}
const settings = (how: 'waiting' | 'failed') => ({
  render: () => (
    <Held name="settings: the agent" how={how}>
      <SettingsButton />
    </Held>
  ),
  setup: openAgentPage,
})

// A document being written: the editor is the part.
const [, interviews] = PAZAR.documents
const writing = (how: 'waiting' | 'failed') => () => (
  <Held name="document editor" how={how}>
    <DocReaderView d={interviews} body={{ text: DOC_TEXTS[interviews.title] }} me="demo" editing onClose={none} onDownload={none} onPlace={none} onEdit={none} onSave={none} />
  </Held>
)

// Docs as the page: its head and what makes things are there, its list is the part.
const docs = (how: 'waiting' | 'failed') => screen({ then: () => (holdPart('docs', how), usePlace.setState({ open: 'docs', page: true })) })

// A page whose code is coming: the app's own curtain, held by the page's part.
const page = (of: Part<unknown>) => ({
  size: 'full' as const,
  render: () => (
    <Held name={of.name} how="waiting">
      <Curtain />
      <PartView of={of}>{() => null}</PartView>
    </Held>
  ),
})

// A page whose code could not be fetched after the one reload: the app's error screen, as a tab left open across a
// deploy gets it.
function Throws(): never {
  throw new Error('Failed to fetch dynamically imported module (the gallery’s own, to show this screen)')
}
const pageFailed = {
  size: 'full' as const,
  render: () => (
    <Crash at="/gallery">
      <Throws />
    </Crash>
  ),
}

// Code asked for in a handler shows in its caller's own place: the line at the foot.
const foot = (jobs: Omit<Job, 'id'>[]) => ({ size: 'full' as const, render: () => <Toast />, setup: (_c: GalleryCtx) => useWork.setState({ jobs: jobs.map((j, i) => ({ ...j, id: i + 1 })) }) })

// ---- Every part of the app: when it comes, what stands there meanwhile, what a failed fetch shows.
const MOMENT = { after: 'right after the first screen', workspace: 'when a workspace opens', opened: 'when opened' } as const
const grid: CSSProperties = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 2fr) minmax(0, 2fr)', gap: 'var(--space-4) var(--space-6)', alignItems: 'start', width: 'calc(var(--control-xl) * 30)', maxWidth: '100%' }
const head: CSSProperties = { color: 'var(--fg-dim)', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', textTransform: 'uppercase' }
const words: CSSProperties = { margin: 0, color: 'var(--fg-muted)', fontSize: 'var(--text-sm)' }
const name: CSSProperties = { margin: 0, color: 'var(--fg)', fontSize: 'var(--text-sm)' }
const rule: CSSProperties = { gridColumn: '1 / -1', borderTop: '1px dashed var(--line)' }

function Waiting({ of }: { of: Part<unknown> }) {
  const w = of.shows.waits
  if (w.as === 'curtain') return <p style={words}>the curtain holds the whole page, its line saying “{w.says}”</p>
  if (w.as === 'nothing') return <p style={words}>nothing: the page shows without it meanwhile</p>
  if (w.as === 'caller') return <p style={words}>its caller shows it: {w.says}</p>
  return <PartWait of={of} />
}

function Failing({ of }: { of: Part<unknown> }) {
  const f = of.shows.fails
  if (f === 'says') return <PartFailed />
  if (f === 'throws') return <p style={words}>the page’s own error screen: “A new version is out. Reload to get it.” after a deploy, else “Something went wrong drawing this page.”</p>
  if (f === 'nothing') return <p style={words}>nothing: the page goes on without it</p>
  return <p style={words}>its caller shows it: {f.says}</p>
}

function EveryPart() {
  const parts = allParts().filter((p) => !p.name.startsWith(MINE))
  const order = ['after', 'workspace', 'opened']
  const sorted = [...parts].sort((a, b) => order.indexOf(a.moment) - order.indexOf(b.moment) || a.name.localeCompare(b.name))
  return (
    <div style={grid}>
      <span style={head}>part</span>
      <span style={head}>comes</span>
      <span style={head}>while it comes</span>
      <span style={head}>if its fetch fails</span>
      {sorted.map((p) => (
        <div key={p.name} style={{ display: 'contents' }}>
          <span style={rule} />
          <p style={name}>{p.name}</p>
          <p style={words}>{MOMENT[p.moment]}</p>
          <Waiting of={p} />
          <Failing of={p} />
        </div>
      ))}
    </div>
  )
}

export default example({
  name: 'PartView',
  place: 'feedback/loading',
  file: 'src/ui/patterns/PartView.tsx',
  note: 'code that comes later (D-458): each place of the app that waits for code, as a person sees it while the code comes and when its fetch fails. The real components, their part held back (dev only). The onboarding’s code shows nothing while it comes: the page is simply there without it',
  states: {
    'a page: its code coming': { ...page(workspacePage as Part<unknown>), note: 'opening a workspace before its code is here: the curtain, its line bottom right' },
    'the workspaces page: its code coming': page(workspacesPage as Part<unknown>),
    'the backoffice: its code coming': page(backofficePage as Part<unknown>),
    'a page: its code could not be fetched': { ...pageFailed, note: 'after the one reload onto the new version did not help' },
    'settings, the agent’s page: coming': settings('waiting'),
    'settings, the agent’s page: failed': settings('failed'),
    'writing a document: the editor coming': writing('waiting'),
    'writing a document: the editor failed': writing('failed'),
    'Docs as the page: its list coming': docs('waiting'),
    'Docs as the page: its list failed': docs('failed'),
    'importing a workspace: its code coming': { ...foot([{ says: 'Importing lunchpost.zip' }]), note: 'the importer’s code comes on the click; the line at the foot is there from the click on' },
    'importing a workspace: failed': foot([{ says: 'lunchpost.zip wasn’t imported', ended: 'ill', why: NOT_FETCHED }]),
    'the bare part: waiting': () => <Shown make={() => never} />,
    'the bare part: comes into focus': () => <Shown make={comes} focus />,
    'the bare part: failed': () => <Shown make={fails} />,
    'every part, in words': { render: () => <EveryPart />, size: 'full', note: 'every part of the app from the parts files themselves (a new one shows up here by itself): when its code comes, what stands there meanwhile, and when the fetch fails' },
  },
})
