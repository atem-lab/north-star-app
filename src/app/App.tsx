// Plain paths, no `#` (D-070). GitHub Pages has no rewrites, so the build copies index.html to 404.html and every deep
// link still boots the app.
import { MotionConfig } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { takeAwayNext, useAuth } from '../data/auth'
import { useCurtain, useHoldCurtain, usePartHeld, useRevealed } from '../state/curtain'
import { useBackdropPieces } from '../state/backdrop'
import { useDisplay } from '../state/display'
import { useMotion } from '../state/motion'
import { Backdrop } from '../backdrop/Backdrop'
import { backdropLevel } from '../backdrop/sceneClock'
import { DUR } from '../ui/foundation/motionTokens'
import { Curtain } from '../ui/patterns/Curtain'
import { runCells } from '../ui/primitives/Appear'
import { Landing } from '../views/landing/Landing'
import { BACKOFFICE, WORKSPACES, keptAnywhere, workspacePath } from './paths'
import { fetchWorkspaceAhead, rememberSignedIn } from './chunks'
import { backofficePage, workspacePage, workspacesPage } from './app.parts'
import type { Part } from '../state/part'
import { Crash, Quiet } from './Crash'
import { faultPoint } from '../situations/faults'
import type { WorkspaceLayout } from '../views/workspace/canvas/WorkspaceLayout'

// The first load is the landing's (D-451, docs/specs/loading.md): a signed-in page's code comes when someone is signed
// in, asked for at once when they were last time (boot.ts).
// Each page is a part (app.parts.ts); while its code comes the curtain holds, the field flowing, as for any loading
// (D-025), and a fetch that failed goes to `Crash`.

export function App() {
  const reduced = useMotion((s) => s.reduced)
  return (
    // The in-app motion setting (follow system / full / reduced) drives every motion animation.
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Whole>
          <Shell />
        </Whole>
      </BrowserRouter>
    </MotionConfig>
  )
}

// Round the whole shell: an error outside the routes (the shell itself) says so too, never a blank page.
function Whole({ children }: { children: ReactNode }) {
  return (
    <Crash at={useLocation().pathname}>
      {children}
    </Crash>
  )
}

const showPage = () => useCurtain.getState().setRevealed(true)

function Shell() {
  if (import.meta.env.DEV) faultPoint('shell')
  const { isLoading, user, error, signedOut } = useAuth()
  // Signing out goes back to the landing at `/`. Opening a link while signed out shows the landing at `/` too, and
  // signing in then continues to that link (kept in the page's history entry, so a reload keeps it); a link left over
  // from signing out is not remembered.
  const fontsReady = useFontsReady()
  const page = useRef<HTMLDivElement>(null)
  const shown = useShownPage(page)
  const { pathname } = shown
  const inWorkspace = pathname.startsWith(`${WORKSPACES}/`)
  // Switching the background off applies to signed-in pages only; the landing always flows (D-063). While auth
  // is still loading, assume the choice applies, so a signed-in user who turned it off never sees it flash in.
  const field = useDisplay((s) => s.background) === 'on' || (!isLoading && !user)
  // The field is full on the landing and the workspaces page; on a canvas it steps back as pieces come (D-385).
  // While a canvas loads (no count yet) it keeps the level it had, so going from one workspace to another never
  // brings the field up for a moment between them.
  const pieces = useBackdropPieces((s) => s.pieces)
  const lastLevel = useRef(1)
  const level = !user || !inWorkspace ? 1 : pieces === null ? lastLevel.current : backdropLevel(pieces)
  lastLevel.current = level
  useHoldCurtain('auth', isLoading)
  const revealed = useRevealed()
  useHoldCurtain('fonts', !fontsReady)
  // Signed in, a workspace is likely next: its code is fetched while the page is idle.
  useEffect(() => (user ? fetchWorkspaceAhead() : undefined), [user])
  useEffect(() => {
    if (!isLoading) rememberSignedIn(Boolean(user))
  }, [isLoading, user])

  return (
    <>
      {/* Fades between levels, and once at 0 its canvas goes, so it costs nothing (D-385). */}
      {field && (
        <Quiet>
          <Backdrop level={level} />
        </Quiet>
      )}
      {!isLoading && (
        // A page still loading is never seen half made, with the curtain up or before it comes: hidden until revealed.
        // No box of its own, so pages lie in the root as before.
        <div ref={page} style={{ display: 'contents', visibility: revealed ? undefined : 'hidden' }}>
          {/* A page that throws, or whose code can't load, says so instead of leaving the screen blank. */}
          <Crash at={pathname}>
            <Routes location={shown}>
              {user ? (
                <>
                  <Route
                    path={WORKSPACES}
                    element={
                      <PagePart of={workspacesPage}>
                        {(m) => <m.Workspaces user={user} />}
                      </PagePart>
                    }
                  />
                  <Route
                    path={`${WORKSPACES}/:wid`}
                    element={
                      <PagePart of={workspacePage}>
                        {(m) => <OneWorkspace Layout={m.WorkspaceLayout} />}
                      </PagePart>
                    }
                  />
                  <Route
                    path={BACKOFFICE}
                    element={
                      <PagePart of={backofficePage}>
                        {(m) => <m.Backoffice user={user} />}
                      </PagePart>
                    }
                  />
                  <Route path="/" element={<AfterSignIn />} />
                  <Route path={`${WORKSPACES}/:wid/*`} element={<ToWorkspace />} />
                  <Route path="*" element={<ToWorkspaces />} />
                </>
              ) : (
                <>
                  <Route path="/" element={<Landing error={error?.message} />} />
                  <Route path="*" element={<ToLanding remember={!signedOut} />} />
                </>
              )}
            </Routes>
          </Crash>
        </div>
      )}
      {/* A curtain that fails lets the page show rather than hide it for good. */}
      <Quiet onError={showPage}>
        <Curtain field={field} />
      </Quiet>
    </>
  )
}

// A new workspace is a new layout (`key`): going from one to another in place (back and forward) never draws a frame
// of the one before's data under the new id, nor writes its picture into the new one's summary (glance.ts).
function OneWorkspace({ Layout }: { Layout: typeof WorkspaceLayout }) {
  const { wid = '' } = useParams()
  return <Layout key={wid} />
}

const isPage = (pathname: string) => pathname === WORKSPACES || pathname.startsWith(`${WORKSPACES}/`)

// The page shown follows the address: going from one page to another (the workspaces page, a workspace), the one you
// leave breaks cell by cell first, as a canvas does for the next (WorkspaceLayout), then the new one loads and builds.
// `page` holds the pages' own elements. Anything else (a focus, a canvas, signing in or out) is the address at once.
function useShownPage(page: RefObject<HTMLElement | null>) {
  const location = useLocation()
  const [shown, setShown] = useState(location)
  const leaving = shown.pathname !== location.pathname && isPage(shown.pathname) && isPage(location.pathname)
  useLayoutEffect(() => {
    if (!leaving) return setShown(location)
    const els = [...(page.current?.children ?? [])] as HTMLElement[]
    // Nothing drawn to break (still loading under the curtain): the next page at once.
    if (!els.length || !useCurtain.getState().revealed) return setShown(location)
    let left = els.length
    const stops = els.map((el) => runCells(el, 'exit', 0, DUR.exit, () => --left || setShown(location)))
    // Gone back before it broke: whole again.
    return () => {
      stops.forEach((stop) => stop())
      els.forEach((el) => (el.style.clipPath = ''))
    }
  }, [location, leaving, page])
  return leaving ? shown : location
}

// A page whose code is a part (app.parts.ts): the curtain holds with the part's own line while it comes, and a fetch
// that failed goes to `Crash` (`fails: 'throws'`), by the same hook as PartView; without PartView's other waits, which
// the first load doesn't carry.
function PagePart<M>({ of, children }: { of: Part<M>; children: (page: M) => ReactNode }) {
  const { here } = usePartHeld(of)
  return here ? <>{children(here)}</> : null
}

type Continue = { next?: string }

function ToLanding({ remember }: { remember: boolean }) {
  const { pathname, search } = useLocation()
  const state: Continue | undefined = remember ? { next: pathname + search } : undefined
  return <Navigate to="/" replace state={state} />
}

// A workspace's path with more after it: the workspace, its `?` kept (C3).
function ToWorkspace() {
  const { wid } = useParams()
  const { search } = useLocation()
  return <Navigate to={`${workspacePath(wid!)}${search}`} replace />
}

// A path the app doesn't know: the workspaces page, with only what means something there (C3).
function ToWorkspaces() {
  return <Navigate to={`${WORKSPACES}${keptAnywhere(useLocation().search)}`} replace />
}

// Where signing in goes on to: the page asked for before it, kept by the router, or by the tab's session across a
// sign-in page (D-493).
function AfterSignIn() {
  const state = (useLocation().state as Continue | null)?.next
  const [next] = useState(() => takeAwayNext())
  return <Navigate to={state ?? next ?? WORKSPACES} replace />
}

function useFontsReady() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let alive = true
    void document.fonts.ready.then(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, [])
  return ready
}
