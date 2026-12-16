// What a scene mounts of the real app (D-315, onboarding.md §6.2b.1): the whole screen, the app's own WorkspaceScreen
// (the HUD over the real CanvasView, which draws a piece in focus too: `?focus=<id>` in the stage's route), in the
// workspace OpenWorkspace opened (D-494). Not WorkspaceLayout's whole page: no coach, settings or presence here.
// The side nav is the app's own (SideNav.tsx); a pick in its `+` menu is refused like every write (the scene shows what
// it would have made with set()).
import { lazy, Suspense, useLayoutEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../data/auth'
import { canEditIn } from '../data/workspaces'
import { WorkspaceScreen } from '../views/workspace/canvas/WorkspaceScreen'
import { useWs } from '../views/workspace/canvas/context'
import { useOwnAddress } from '../state/address'

// The router's navigate, for the director's `ui.focus`.
export function Navigator({ onNavigate }: { onNavigate: (go: (to: string) => void) => void }) {
  const navigate = useNavigate()
  const at = useLocation()
  useLayoutEffect(() => onNavigate((to) => navigate(to)), [navigate, onNavigate])
  // The stage's router is its own: code outside a component reads its address through state/address.ts.
  useOwnAddress()
  // Where the stage is, for check:flows (`?focus=` while a piece is in focus).
  useLayoutEffect(() => void (window.__demo.route = at.pathname + at.search), [at])
  return null
}

// Loaded only by a stage that asks for it (`agent`): the lessons' scenes never pull the agent's code in. Dev only:
// check:flows runs on the dev server, and the built demo (the lessons' frame) has no Firebase stub for what the agent
// imports (changeLog's addDoc broke the build, 2026-12-03).
const Agent = import.meta.env.DEV ? lazy(() => import('../agent/ui/Agent').then((m) => ({ default: m.Agent }))) : null // kit-ok: the demo's own stage, dev only; not a part of the app

export function CanvasScreen({ agent = false }: { agent?: boolean }) {
  const { canvas, workspace } = useWs()
  const { user } = useAuth()
  return (
    <>
      <WorkspaceScreen shown={canvas} editor={canEditIn(workspace, user?.id)} />
      {agent && Agent && (
        <Suspense fallback={null}>
          <Agent />
        </Suspense>
      )}
    </>
  )
}
