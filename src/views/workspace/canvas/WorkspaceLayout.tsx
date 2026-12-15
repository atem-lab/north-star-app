// /workspaces/:wid: loads one workspace and its canvas (D-036, D-174). There are no pages: the old views are archived
// (src/archive/, D-177) and come back as pieces on the canvas.
import { useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { WORKSPACES } from '../../../app/paths'
import { useAuth } from '../../../data/auth'
import { useAiConfig } from '../../../data/workspaceKey'
import { SideNote } from '../../../ui/patterns/SideNote'
import { setReadOnly } from '../../../data/history'
import { setWhole } from '../../../state/whole'
import type { WithId } from '../../../data/hooks'
import type { JoinRequest } from '../../../data/model'
import { usePresenceSession } from '../../../data/presence'
import { useWorkspaceData, type WorkspaceData } from '../../../data/workspaceData'
import { useMarkVisits, useSummaryWriter } from '../../../data/glanceWriters'
import { canvasOf, MAIN, setCanvasHere } from '../../../data/canvases'
import { usePlaceAddress } from '../places/placeAddress'
import { filesAvailable } from '../../../data/documents'
import {
  canEditIn,
  roleOf,
  describeWorkspace,
  DESCRIPTION_MAX,
  ensureMemberEntry,
  isOwnerOf,
  renameWorkspace,
  useJoinRequests,
  useWorkspace } from '../../../data/workspaces'
import { useHoldPage } from '../../../state/curtain'
import { workspacePage } from '../../../app/app.parts'
import { useWork } from '../../../state/work'
import { useEnded } from '../../../ui/foundation/ended'
import { Button } from '../../../ui/primitives/Button'
import { Failed } from '../../../ui/patterns/Failed'
import { AutosaveField } from '../../../ui/primitives/AutosaveField'
import { CommitField } from '../../../ui/primitives/CommitField'
import type { WorkspacePage } from '../../../ui/patterns/SettingsButton'
import { Note, Row, Section } from '../../../ui/patterns/SettingsForm'
import { previewCanvasName, previewHasCanvas, subscribePreview } from '../../../agent/preview'
import { useWorkspaceStore, WorkspaceContext, type WorkspaceCtx } from './context'
import { PeopleSettings } from '../settings/PeopleSettings'
import { WorkspaceKeySettings } from '../settings/WorkspaceKeySettings'
import { useCanvasSwap, WorkspaceScreen } from './WorkspaceScreen'
import { exporting } from './workspace.parts'
import { useEditKeys } from './useEditKeys'
import { Coach } from '../../../onboarding/Coach'
import { Agent } from '../../../agent/ui/Agent'
import { DocReader } from '../documents/DocReader'
import styles from './WorkspaceLayout.module.css'
import { plural } from '../../../model/words'
import { WORKSPACE_NAME_MAX } from '../../../model/limits'

const VIEWER = "You're a viewer in this workspace: an owner can make you an editor."
const NOT_WHOLE = 'The rest of this workspace is still coming. Try again in a moment.'
// The rest coming for longer than this is said at the foot (most workspaces are whole before it).
const SAY_REST_AFTER_MS = 700 // tokens-ok: how long the rest may take unsaid, a wait's patience, not a design value

// Reading may be partial, writing never is (D-458, state/whole.ts): until the whole workspace is here every tracked
// write, undo and redo is refused with the reason, and the agent waits. When the rest takes a while the foot says so,
// and stops saying it when it is here.
function useWholeGate(whole: boolean, loading: boolean, name: string) {
  useLayoutEffect(() => {
    setWhole(whole)
    setReadOnly(whole ? null : NOT_WHOLE, 'loading')
    return () => {
      setWhole(true)
      setReadOnly(null, 'loading')
    }
  }, [whole])
  useEffect(() => {
    if (whole || loading) return
    let job: number | null = null
    const t = setTimeout(() => (job = useWork.getState().start(`Opening the rest of ${name}`)), SAY_REST_AFTER_MS)
    return () => {
      clearTimeout(t)
      if (job !== null) useWork.getState().drop(job)
    }
  }, [whole, loading, name])
}

export function WorkspaceLayout() {
  const { wid = '' } = useParams()
  const workspace = useWorkspace(wid)
  useHoldPage(workspacePage, workspace.isLoading)

  if (workspace.isLoading) return <Status text="Loading workspace" />
  if (workspace.error || !workspace.data) {
    return <NotOpened says="This workspace isn’t here, or you’re not in it." />
  }
  return <Loaded wid={wid} workspace={workspace.data} />
}

function Loaded({ wid, workspace }: { wid: string; workspace: WorkspaceCtx['workspace'] }) {
  const { data, isLoading, whole, error } = useWorkspaceData(wid)
  useHoldPage(workspacePage, isLoading)
  // One of its collections couldn't be read: never opened on part of itself (every write decides from what is loaded,
  // so a delete or an undo here would go wrong, D-458); it says so instead.
  if (error) return <NotOpened says="Part of this workspace couldn’t be read." reload />
  return <Opened wid={wid} workspace={workspace} data={data} isLoading={isLoading} whole={whole} />
}

function Opened({ wid, workspace, data, isLoading, whole }: { wid: string; workspace: WorkspaceCtx['workspace']; data: WorkspaceData; isLoading: boolean; whole: boolean }) {
  const { user } = useAuth()
  useWholeGate(whole, isLoading, workspace.name)
  const [params] = useSearchParams()
  // A plane in focus (D-184) is the view: its name ends the breadcrumb, and the canvas's `+` goes away.
  const focusId = params.get('focus')
  const focused = focusId ? data.pieces.find((p) => p.id === focusId) : undefined
  // The canvas (D-302): the focused piece's, else `?canvas=` when it's one of them, else the first.
  const asked = params.get('canvas')
  // A canvas the agent's preview adds can be shown while the preview is open (S15); drawn again when that changes.
  const previewCanvas = useSyncExternalStore(subscribePreview, () => (asked ? previewHasCanvas(asked) : false))
  // A piece on the canvas asked for through a spot (D-302's session 3) stays on it.
  const sharedHere = !!focused && !!asked && data.spots.some((s) => s.pieceId === focused.id && s.canvasId === asked)
  const canvas = focused && !sharedHere ? canvasOf(focused) : asked && (isLoading || data.canvases.some((c) => c.id === asked) || previewCanvas) ? asked : MAIN
  const shown = useShownCanvas(wid, canvas)
  const ctx = useMemo<WorkspaceCtx>(() => ({ ...data, wid, workspace, canvas: shown }), [data, wid, workspace, shown])
  const store = useWorkspaceStore(ctx)
  const isOwner = isOwnerOf(workspace, user?.id)
  const editor = canEditIn(workspace, user?.id)
  // Only owners may list who's asking (D-098); any of them settles a request.
  const requests = useJoinRequests(isOwner ? wid : null)
  // Your name in the people list (D-098), written when it's missing or changed.
  useEffect(() => {
    if (user) ensureMemberEntry(wid, user).catch(() => {})
  }, [wid, user])
  // Viewers read only (D-098): tracked writes are refused with a toast, and the canvas makes and moves nothing.
  useEffect(() => {
    if (editor) return
    setReadOnly(VIEWER, 'viewer')
    return () => setReadOnly(null, 'viewer')
  }, [editor])
  // Presence (D-065): who's here. The canvas is the only view (D-174), on one of the canvases (D-302).
  usePresenceSession(wid, user, 'canvas', shown)
  // The workspaces page (D-338): when you were last here, and the picture of its first canvas (owners and editors).
  useMarkVisits(wid)
  useSummaryWriter(wid, data, isLoading, editor)
  useEditKeys(wid)
  // The place open and what's open in it, kept in the address (D-423).
  usePlaceAddress(wid)
  return (
    <WorkspaceContext.Provider value={store}>
      <WorkspaceScreen
        shown={shown}
        loading={isLoading}
        editor={editor}
        canvasName={previewCanvasName(shown)}
        settings={(page, part) => (part === 'note' ? page === 'key' && <KeyNote wid={wid} workspace={workspace} /> : <WorkspaceSettings page={page} wid={wid} workspace={workspace} requests={requests.data} />)}
        settingsBadge={requests.data.length}
      >
        {!isLoading && <DocReader />}
        <Coach />
      </WorkspaceScreen>
      {/* The agent (S14, D-312): over the app's box, on the right (D-435). */}
      <Agent />
    </WorkspaceContext.Provider>
  )
}

// The canvas shown (D-302) as it follows the one asked for: the old one breaks cell by cell, then the cameras swap (each
// canvas keeps its own) and the new one builds. The first one, and reduced motion, at once.
function useShownCanvas(wid: string, canvas: string) {
  const [shown, setShown] = useState(canvas)
  // New things go on the canvas shown.
  setCanvasHere(shown)
  useCanvasSwap(wid, canvas, shown, setShown, true)
  return shown
}

// The workspace's pages in the settings modal (D-054, D-064, D-097): general (name, what we're building) and people
// (PeopleSettings.tsx: members and roles, requests, invites, the code; D-062, D-098), the agent key (WorkspaceKeySettings.tsx,
// D-427) and export (D-080, D-246).
type SettingsProps = { page: WorkspacePage; wid: string; workspace: WorkspaceCtx['workspace']; requests: WithId<JoinRequest>[] }

// Under `agent key` in Settings' menu (D-491): `no key yet`, for an owner, who can give one; read only while Settings is
// open.
function KeyNote({ wid, workspace }: { wid: string; workspace: WorkspaceCtx['workspace'] }) {
  const { user } = useAuth()
  return roleOf(workspace, user?.id) === 'owner' ? <NoKeyYet wid={wid} /> : null
}

function NoKeyYet({ wid }: { wid: string }) {
  const config = useAiConfig(wid)
  return config.isLoading || config.error || config.data?.hasKey ? null : <SideNote waits>no key yet</SideNote>
}

function WorkspaceSettings({ page, wid, workspace, requests }: SettingsProps) {
  const [error, setError] = useState<string | null>(null)
  const { user } = useAuth()
  const editor = canEditIn(workspace, user?.id)

  if (page === 'people') return <PeopleSettings wid={wid} workspace={workspace} requests={requests} />
  if (page === 'export') return <ExportSection wid={wid} workspace={workspace} />
  if (page === 'key') return <WorkspaceKeySettings wid={wid} workspace={workspace} />

  const run = (p: Promise<unknown>) => {
    setError(null)
    p.catch((e: Error) => setError(e.message))
  }
  return (
    <>
      <Section note={editor ? undefined : "You're a viewer here: an owner can make you an editor."}>
        <Row label="name" hint="Shown in the breadcrumb and on the workspaces page.">
          {editor ? <CommitField line empty="undo" label="Workspace name" value={workspace.name} maxLength={WORKSPACE_NAME_MAX} onSave={(n) => n.trim() && void renameWorkspace(wid, n)} /> : <p>{workspace.name}</p>}
        </Row>
        <Row wide label="what we're building" hint="A sentence or two. The agent reads it first.">
          {editor ? (
            <AutosaveField
              well
              multiline
              rows={3}
              className={`${styles.input} ${styles.about}`}
              label="what we're building"
              placeholder="e.g. Tablebook: shift scheduling for independent restaurants"
              maxLength={DESCRIPTION_MAX}
              value={workspace.description ?? ''}
              onSave={(d) => run(describeWorkspace(wid, d))}
            />
          ) : (
            <p>{workspace.description || 'not written yet'}</p>
          )}
        </Row>
      </Section>
      {error && <Note tone="error">! {error}</Note>}
    </>
  )
}

// The whole workspace as a .zip (D-246), read fresh when asked; what was packed is said after.
function ExportSection({ wid, workspace }: { wid: string; workspace: WorkspaceCtx['workspace'] }) {
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [ended, end] = useEnded()
  const [error, setError] = useState<string | null>(null)
  const [packed, setPacked] = useState<string | null>(null)

  const run = async () => {
    if (!user) return
    setBusy(true)
    end()
    setError(null)
    setPacked(null)
    // Packing reads the whole workspace: said at the foot too, so the settings can be closed meanwhile (D-453).
    const { start, end: endJob } = useWork.getState()
    const job = start(`Packing ${workspace.name}`)
    try {
      const { exportWorkspace, download, fileSlug, zipBundle } = await exporting.load()
      const { bundle, leftOut } = await exportWorkspace(wid, user.id, workspace)
      download(zipBundle(bundle), `${fileSlug(workspace.name)}-${new Date().toISOString().slice(0, 10)}.zip`)
      const cards = bundle.customers.length + bundle.problems.length + bundle.competitors.length + bundle.ideas.length + bundle.features.length + bundle.packages.length
      const n = plural
      setPacked(
        `Packed ${n(bundle.pieces.length, 'piece')}, ${n(cards, 'card')}, ${n(bundle.edges.length, 'link')}, ${n(bundle.labels.length, 'text item')}, ` +
          `${n(bundle.cells.length, 'cell')} and ${n(bundle.documents.length, 'document')}.` +
          (leftOut ? ` ${n(leftOut, 'file')} (images, PDFs) stayed behind: ${filesAvailable ? "they couldn't be read." : "files can't travel until Storage is live."}` : ''),
      )
      end('well')
      endJob(job, 'well', `${workspace.name} is packed`)
    } catch (e) {
      setError((e as Error).message)
      end('ill')
      endJob(job, 'ill', `${workspace.name} wasn't packed`, (e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Section>
        <Row
          label="the workspace as a .zip"
          hint="Everything on every canvas and the documents you can see, to import again from the workspaces page. Members, invite codes and threads stay here."
        >
          <Button tone="primary" onClick={() => void run()} working={busy} ended={ended}>
            download .zip
          </Button>
        </Row>
      </Section>
      {packed && <Note>{packed}</Note>}
      {error && <Note tone="error">! {error}</Note>}
    </>
  )
}

function Status({ text }: { text: string }) {
  return (
    <main className={styles.status}>
      <p>{text}</p>
    </main>
  )
}

// A workspace that couldn't be opened, said as every failure is (D-466): the red lamp, why, `reload` when that may put
// it right, and the way back (the main button when it's the only one).
function NotOpened({ says, reload }: { says: string; reload?: boolean }) {
  const go = useNavigate()
  return (
    <main className={styles.notOpened}>
      <Failed says={says} page>
        {reload && (
          <Button size="lg" tone="main" onClick={() => location.reload()}>
            reload
          </Button>
        )}
        <Button size="lg" tone={reload ? undefined : 'main'} onClick={() => go(WORKSPACES)}>
          ← back to workspaces
        </Button>
      </Failed>
    </main>
  )
}
