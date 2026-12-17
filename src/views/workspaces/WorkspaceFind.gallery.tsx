import { useRef, useState } from 'react'
import { example } from '../../gallery/example'
import { none } from '../../gallery/samples'
import { FEW, GLANCE } from '../../gallery/workspacesSamples'
import { workspaceHues } from './glanceWords'
import { WORKSPACE_NAME_MAX } from '../../model/limits'
import { WorkspaceFind, type Note, type Row } from './WorkspaceFind'

const hues = workspaceHues(FEW)
const visits = Object.fromEntries(FEW.map((w) => [w.id, { visited: GLANCE[w.id]?.visited }]))

// The page's own matching, cut down: your workspaces by name, then a new one (and a code, when it reads as one).
function Live({ start = '', note = null }: { start?: string; note?: Note | null }) {
  const [typed, setTyped] = useState(start)
  const [pick, setPick] = useState(0)
  const field = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)
  const q = typed.trim()
  const rows: Row[] = q
    ? [...FEW.filter((w) => w.name.toLowerCase().includes(q.toLowerCase())).map((w) => ({ kind: 'ws' as const, w })), { kind: 'new' as const, name: q, again: FEW.some((w) => w.name.toLowerCase() === q.toLowerCase()) }, ...(/^[A-Z]{4}-[A-Z]{4}$/i.test(q) ? [{ kind: 'code' as const, code: q.toUpperCase() }] : [])]
    : []
  return (
    <WorkspaceFind fieldRef={field} typed={typed} onType={(v) => (setTyped(v), setPick(0))} placeholder="Find, or name a new workspace" maxLength={WORKSPACE_NAME_MAX} rows={rows} pick={pick} visits={visits} hues={hues} busy={false} note={note} onPick={setPick} onRun={none} onSubmit={none} onNew={none} onJoin={none} onKeyDown={none} onOpenNoted={none} />
  )
}

export default example({
  name: 'Workspace find',
  place: 'screens/workspaces',
  file: 'src/views/workspaces/WorkspaceFind.tsx',
  note: 'the workspaces page’s one field (D-480): find, start, or paste a code; nothing typed, `+ new` and `join` beside it (D-506); the kit’s Field and Button, what it found under it',
  states: {
    empty: { size: [480, 120], render: () => <Live /> },
    'typed a name': { size: [480, 320], render: () => <Live start="pa" /> },
    'typed a name you have': { size: [480, 260], render: () => <Live start="Pazar" /> },
    'typed a code': { size: [480, 260], render: () => <Live start="ABCD-EFGH" /> },
    'a note': { size: [480, 160], render: () => <Live note={{ text: 'Request sent. An owner lets you in from their settings; it waits on this page until then.', tone: 'ok' }} /> },
  },
})
