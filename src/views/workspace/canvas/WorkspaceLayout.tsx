// /workspaces/:wid: loads one workspace and its canvas (D-036, D-174). There are no pages: the old views are archived
// (src/archive/, D-177) and come back as pieces on the canvas.
import { CURRENCIES, DEFAULT_CURRENCY, isCurrency, type Currency } from '../../../model/values'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../../../data/auth'
import { useAiConfig } from '../../../data/workspaceKey'
import { SideNote } from '../../../ui/patterns/SideNote'
import { setReadOnly } from '../../../data/history'
import type { WithId } from '../../../data/hooks'
import type { JoinRequest } from '../../../data/model'
import { usePresenceSession } from '../../../data/presence'
import { useMarkVisits, useSummaryWriter } from '../../../data/glanceWriters'
import { usePlaceAddress } from '../places/placeAddress'
import { filesAvailable } from '../../../data/documents'
import {
  canEditIn,
  roleOf,
  describeWorkspace,
  setCurrency,
  DESCRIPTION_MAX,
  ensureMemberEntry,
  isOwnerOf,
  renameWorkspace,
  useJoinRequests,
  } from '../../../data/workspaces'
import { useWork } from '../../../state/work'
import { useHoldPage } from '../../../state/curtain'
import { workspacePage } from '../../../app/app.parts'
import { useEnded } from '../../../ui/foundation/ended'
import { Button } from '../../../ui/primitives/Button'
import { AutosaveField } from '../../../ui/primitives/AutosaveField'
import { CommitField } from '../../../ui/primitives/CommitField'
import { closeSettings, type WorkspacePage } from '../../../ui/patterns/SettingsButton'
import { openBundles } from '../bundles/bundlesAt'
import { Note, Row, Section } from '../../../ui/patterns/SettingsForm'
import { previewCanvasName, previewHasCanvas, subscribePreview } from '../../../agent/preview'
import type { WorkspaceCtx } from './context'
import { OpenWorkspace, type Open } from './OpenWorkspace'
import { WorkspaceScreen } from './WorkspaceScreen'
import { workspacePages } from '../settings/settings.parts'
import { PartView } from '../../../ui/patterns/PartView'
import { Select } from '../../../ui/patterns/Select'
import { exporting } from './workspace.parts'
import { useEditKeys } from './useEditKeys'
import { Coach } from '../../../onboarding/Coach'
import { Agent } from '../../../agent/ui/Agent'
import { DocReader } from '../documents/DocReader'
import styles from './WorkspaceLayout.module.css'
import { plural } from '../../../model/words'
import { WORKSPACE_NAME_MAX } from '../../../model/limits'

const VIEWER = "You're a viewer in this workspace: an owner can make you an editor."

export function WorkspaceLayout() {
  const { wid = '' } = useParams()
  return (
    <OpenWorkspace wid={wid} useShownElsewhere={usePreviewCanvas} useHold={useHoldWorkspace}>
      {(open) => <Page {...open} />}
    </OpenWorkspace>
  )
}

// The curtain held while the workspace loads, with its page's key and words.
function useHoldWorkspace(loading: boolean) {
  useHoldPage(workspacePage, loading)
}

// A canvas only the agent's preview has (S15), shown while the preview is open; drawn again when that changes.
function usePreviewCanvas(asked: string | null) {
  return useSyncExternalStore(subscribePreview, () => (asked ? previewHasCanvas(asked) : false))
}

// The page round an opened workspace: who may write, presence, visits, the address, settings, the coach and the agent.
function Page({ wid, workspace, data, isLoading, shown }: Open) {
  const { user } = useAuth()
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
    <>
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
    </>
  )
}

// The workspace's pages in the settings modal (D-054, D-064, D-097): general (name, what we're building), card types
// (a way to Bundles, where they are since D-538 phase 2 step 5) and people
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

  if (page === 'export') return <ExportSection wid={wid} workspace={workspace} />
  if (page === 'types')
    return (
      <Section>
        <Row label="in Bundles" hint="The bundles here, the types made here and how they link: seen and changed in Bundles, beside the canvas.">
          <Button size="sm" onClick={() => (closeSettings(), openBundles())}>
            open Bundles
          </Button>
        </Row>
      </Section>
    )
  if (page === 'people' || page === 'key')
    return (
      <PartView of={workspacePages}>
        {(m) => (page === 'people' ? <m.PeopleSettings wid={wid} workspace={workspace} requests={requests} /> : <m.WorkspaceKeySettings wid={wid} workspace={workspace} />)}
      </PartView>
    )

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
        <Row label="money in" hint="What every money field here counts in.">
          {editor ? (
            <Select<Currency> ariaLabel="What money is counted in" value={isCurrency(workspace.currency) ? workspace.currency : DEFAULT_CURRENCY} options={CURRENCIES.map((c) => ({ value: c, label: c }))} onChange={(c) => run(setCurrency(wid, c))} />
          ) : (
            <p>{isCurrency(workspace.currency) ? workspace.currency : DEFAULT_CURRENCY}</p>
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

