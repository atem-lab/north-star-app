// A workspace opened (D-036, D-458): its document read, then everything in it in two tiers, a store made over them
// and the canvas shown chosen; never opened on part of itself. The app's /workspaces/:wid opens one so
// (WorkspaceLayout.tsx, which adds the rest of the page), and so do the lessons' stage and the gallery, over Firebase in
// memory (D-494): one way in, whatever answers.
import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { WORKSPACES } from '../../../app/paths'
import { setReadOnly } from '../../../data/history'
import { setWhole } from '../../../state/whole'
import { useWorkspaceData, type WorkspaceData } from '../../../data/workspaceData'
import { canvasOf, MAIN, setCanvasHere } from '../../../data/canvases'
import { useWorkspace } from '../../../data/workspaces'
import type { Store } from '../../../data/wsStore'
import { useWork } from '../../../state/work'
import { Button } from '../../../ui/primitives/Button'
import { Failed } from '../../../ui/patterns/Failed'
import { useWorkspaceStore, WorkspaceContext, type WorkspaceCtx } from './context'
import { useCanvasSwap } from './WorkspaceScreen'
import { cardsMoved } from '../../../model/cardMove'
import styles from './OpenWorkspace.module.css'

const NOT_WHOLE = 'The rest of this workspace is still coming. Try again in a moment.'
// The rest coming for longer than this is said at the foot (most workspaces are whole before it).
const SAY_REST_AFTER_MS = 700 // tokens-ok: how long the rest may take unsaid, a wait's patience, not a design value

// What an opened workspace gives what draws it.
export type Open = {
  wid: string
  workspace: WorkspaceCtx['workspace']
  data: WorkspaceData
  // The frame not here yet (the curtain waits for it), and both tiers here.
  isLoading: boolean
  whole: boolean
  // The canvas shown (D-302).
  shown: string
  store: Store
}
type Draw = {
  children: (open: Open) => ReactNode
  // A canvas asked for that only something over the workspace has (the agent's preview, S15): the app's page says so;
  // the lessons' stage and the gallery have none (and never load the agent for it).
  useShownElsewhere?: (canvas: string | null) => boolean
  // What waits while it loads: the app's page holds the curtain (its part's key and words); the stage and the gallery
  // have no curtain, and never take the app's pages into their code for it.
  useHold?: (loading: boolean) => void
}
const nowhereElse = () => false
const noHold = () => {}

export function OpenWorkspace({ wid, children, useShownElsewhere, useHold = noHold }: { wid: string } & Draw) {
  const workspace = useWorkspace(wid)
  useHold(workspace.isLoading)

  if (workspace.isLoading) return <Status text="Loading workspace" />
  if (workspace.error || !workspace.data) {
    return <NotOpened says="This workspace isn’t here, or you’re not in it." />
  }
  return (
    <Loaded wid={wid} workspace={workspace.data} useShownElsewhere={useShownElsewhere} useHold={useHold}>
      {children}
    </Loaded>
  )
}

function Loaded({ wid, workspace, children, useShownElsewhere, useHold = noHold }: { wid: string; workspace: Open['workspace'] } & Draw) {
  const { data, isLoading, whole, error } = useWorkspaceData(wid, cardsMoved(workspace))
  useHold(isLoading)
  // One of its collections couldn't be read: never opened on part of itself (every write decides from what is loaded,
  // so a delete or an undo here would go wrong, D-458); it says so instead.
  if (error) return <NotOpened says="Part of this workspace couldn’t be read." reload />
  return <Opened wid={wid} workspace={workspace} data={data} isLoading={isLoading} whole={whole} useShownElsewhere={useShownElsewhere}>{children}</Opened>
}

function Opened({ wid, workspace, data, isLoading, whole, children, useShownElsewhere = nowhereElse }: Omit<Open, 'shown' | 'store'> & Draw) {
  useWholeGate(whole, isLoading, workspace.name)
  const [params] = useSearchParams()
  // A plane in focus (D-184) is the view: the canvas shown is its own.
  const focusId = params.get('focus')
  const focused = focusId ? data.pieces.find((p) => p.id === focusId) : undefined
  // The canvas (D-302): the focused piece's, else `?canvas=` when it's one of them, else the first.
  const asked = params.get('canvas')
  // A canvas the agent's preview adds can be shown while the preview is open (S15); drawn again when that changes.
  const previewCanvas = useShownElsewhere(asked)
  // A piece on the canvas asked for through a spot (D-302's session 3) stays on it.
  const sharedHere = !!focused && !!asked && data.spots.some((s) => s.pieceId === focused.id && s.canvasId === asked)
  const canvas = focused && !sharedHere ? canvasOf(focused) : asked && (isLoading || data.canvases.some((c) => c.id === asked) || previewCanvas) ? asked : MAIN
  const shown = useShownCanvas(wid, canvas)
  const ctx = useMemo<WorkspaceCtx>(() => ({ ...data, wid, workspace, canvas: shown }), [data, wid, workspace, shown])
  const store = useWorkspaceStore(ctx)
  return <WorkspaceContext.Provider value={store}>{children({ wid, workspace, data, isLoading, whole, shown, store })}</WorkspaceContext.Provider>
}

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

// The canvas shown (D-302) as it follows the one asked for: the old one breaks cell by cell, then the cameras swap (each
// canvas keeps its own) and the new one builds. The first one, and reduced motion, at once.
function useShownCanvas(wid: string, canvas: string) {
  const [shown, setShown] = useState(canvas)
  // New things go on the canvas shown.
  setCanvasHere(shown)
  useCanvasSwap(wid, canvas, shown, setShown, true)
  return shown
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
