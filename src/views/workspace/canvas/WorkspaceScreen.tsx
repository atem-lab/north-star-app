// The workspace's screen as it's arranged (D-397): the spine down the left (D-496: where you are, what you do, the pages) beside the
// canvas shown, and the finder. Pure: it reads the workspace it's given (`useWs()`), so the app (WorkspaceLayout, which
// loads it), a lesson's demo (demo/views.tsx) and the gallery mount this one and a change to the HUD reaches all three;
// the demo had a copy written by hand.
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { KIND_NAME, kindOfPiece } from '../../../data/pieces'
import { swapCam } from './viewStore'
import { isReducedMotion } from '../../../state/motion'
import { DUR } from '../../../ui/foundation/motion'
import { Toast } from '../../../ui/patterns/Toast'
import { PeopleHere } from './PeopleHere'
import type { WorkspaceSettings } from '../../../ui/patterns/SettingsButton'
import { runCells } from '../../../ui/primitives/Appear'
import { Finder } from '../find/Finder'
import { ThreadsTool } from '../threads/ThreadsTool'
import { TasksTool } from '../deck/TasksTool'
import { DocsTool } from '../documents/DocsTool'
import { BundlesTool } from '../bundles/BundlesTool'
import { AgentTool } from '../../../agent/ui/AgentTool'
import { PartView } from '../../../ui/patterns/PartView'
import { useAuth } from '../../../data/auth'
import { recorder, soundPlayer } from '../documents/documents.parts'
import { stopSound, useSound } from '../documents/playing'
import { useOfferKept, useRecording } from '../documents/recording'
import { dropGone } from '../../../ui/foundation/rightColumn'
import { CanvasBehind, Places } from '../places/Places'
import { PLACE_NAME, usePlace } from '../places/placeStore'
import { Spine } from './Spine'
import { CanvasCover } from './CanvasSwitch'
import { CanvasView } from './CanvasView'
import { useWs } from './context'
import { PlaceTools, SideNav } from './SideNav'
import { CardTypesDoor } from '../cardTypes/CardTypesDoor'
import styles from './WorkspaceLayout.module.css'

type Props = {
  // The canvas shown (D-302).
  shown: string
  // The workspace still loading: the HUD alone, its name not yet a prompt.
  loading?: boolean
  editor: boolean
  // A canvas's name when the workspace doesn't hold it yet (one the agent's preview adds).
  canvasName?: string
  settings?: WorkspaceSettings
  settingsBadge?: number
  // What else lies on the screen (the app's: a document's window, the toast, the coach).
  children?: ReactNode
}

// A card or a task deleted (by anyone) takes its tab on the right with it. Its own part, so a write draws only this.
function TabsThere() {
  const { cards, tasks } = useWs()
  useEffect(() => dropGone((id) => cards.some((c) => c.id === id) || tasks.some((t) => t.id === id)), [cards, tasks])
  return null
}

// What plays, or what is being recorded, at the foot (D-519); leaving the workspace stops either.
function Sounding() {
  const up = useSound((s) => !!s.d)
  const { wid } = useWs()
  const { user } = useAuth()
  const recording = useRecording((s) => s.phase !== 'off')
  useOfferKept(wid, user?.id)
  useEffect(
    () => () => {
      stopSound()
      void recorder.now()?.leave()
    },
    [],
  )
  // One bar at a time: what is being recorded first.
  if (recording) return <PartView of={recorder}>{(m) => <m.RecordBar />}</PartView>
  return up ? <PartView of={soundPlayer}>{(m) => <m.SoundBar />}</PartView> : null
}

export function WorkspaceScreen({ shown, loading = false, editor, settings, settingsBadge, children }: Props) {
  const { wid, workspace, pieces, threads, documents } = useWs()
  const [params] = useSearchParams()
  // A plane in focus (D-184) is the view: its name ends the breadcrumb, and the canvas's `+` goes away.
  const focusId = params.get('focus')
  const focused = focusId ? pieces.find((p) => p.id === focusId) : undefined
  const placePage = usePlace((s) => (s.page ? s.open : null))
  // Open beside the canvas, its tools stand under the canvas's (D-524).
  const beside = usePlace((s) => (s.page ? null : s.open))
  return (
    // `main`: where the keyboard's place goes when what held it has gone (a window closing after what opened it went,
    // focus.ts), as on the workspaces page; focusable by script only.
    <main className={styles.app} data-app>
      <Spine
        name={workspace.name}
        // The canvas shown, its box opening the canvases (D-302); not on a page, where the canvases' switch isn't the
        // page's (D-419), nor while the workspace loads.
        canvas={placePage || loading ? undefined : (narrow) => <CanvasCover narrow={narrow} />}
        // A document on its own goes by its document's title (D-232).
        focused={
          focused && !placePage
            ? { name: focused.name || documents?.find((d) => d.id === focused.docId)?.title || KIND_NAME[kindOfPiece(focused)] }
            : undefined
        }
        doing={placePage ? PLACE_NAME[placePage] : focused ? 'On this piece' : 'On the canvas'}
        actions={<SideNav wid={wid} focused={focused} editor={editor} />}
        beside={beside && !loading ? { name: PLACE_NAME[beside], actions: <PlaceTools place={beside} editor={editor} /> } : undefined}
        // The pages (D-412): Talk, Tasks and Docs beside the canvas or as the page (the canvas is the cover on top).
        pages={
          <>
            <ThreadsTool wid={wid} threads={threads} />
            <TasksTool />
            <DocsTool />
            <BundlesTool />
            <AgentTool />
          </>
        }
        people={<PeopleHere />}
        settings={settings}
        settingsBadge={settingsBadge}
      />
      {/* One per canvas (D-302): going to another builds it anew, its camera its own. */}
      {!loading && <TabsThere />}
      <CanvasBehind>{!loading && <CanvasView key={shown} />}</CanvasBehind>
      {/* Talk, Tasks and Docs beside the canvas, or one as the page in its place (D-412). */}
      {!loading && <Places editor={editor} />}
      {/* The finder (⌘F, the side nav's compass): nothing drawn until it's opened. */}
      {!loading && <Finder />}
      {/* The card types window (D-499): here, not with the canvas's tools, so Settings opens it over any page. */}
      {!loading && <CardTypesDoor editor={editor} />}
      {/* What was just done, and the work going on in the background (D-453): part of the screen, so a lesson's
          scene shows it as the app does. */}
      {!loading && <Sounding />}
      <Toast />
      {children}
    </main>
  )
}

// The canvas shown as it follows the one asked for (D-302): the old one breaks cell by cell, then the cameras swap
// (each canvas keeps its own), `show` makes the new one the one shown, and it builds. Reduced motion, at once. `once`:
// only after a canvas has been on screen (one found as the workspace loads, a focused plane's, isn't animated).
export function useCanvasSwap(wid: string, asked: string, shown: string, show: (canvas: string) => void, once = false) {
  const built = useRef(!once)
  const swapped = useRef(false)
  const latest = useRef(show)
  latest.current = show
  const canvasEl = () => document.querySelector<HTMLElement>('[data-app] [role="application"][aria-label="Canvas"]')
  useLayoutEffect(() => {
    if (asked === shown) return
    const swap = () => {
      swapCam(wid, shown, asked)
      swapped.current = true
      latest.current(asked)
    }
    const el = canvasEl()
    if (!built.current || !el || isReducedMotion()) return swap()
    return runCells(el, 'exit', 0, DUR.exit, swap)
  }, [wid, asked, shown])
  useEffect(() => void (built.current ||= !!canvasEl()))
  useLayoutEffect(() => {
    const el = canvasEl()
    if (!swapped.current || !el) return
    swapped.current = false
    return runCells(el, 'enter', 0, 320)
  }, [shown])
}
