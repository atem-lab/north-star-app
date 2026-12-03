// A place beside the canvas, and a place as the page (D-412, docs/specs/shell.md).
// - PlaceColumn: a column on the left ground, beside the HUD's rail (EdgeColumn, D-387, D-395): the place's name and
//   its tools in the head with `full` and `×`; its right edge dragged.
// - PlacePage: the place as the whole window, as the canvas is and a piece in focus (D-457): only the breadcrumb on
//   top, ending with its name; what it shows and its tools on that row, at the right, `beside the canvas` last; Escape
//   back beside the canvas. It spreads from its column cell by cell, as a focus does, and draws back into it. The
//   canvas stays mounted under it, hidden once it has arrived (CanvasBehind), so its camera and selection are as they were.
// - Places: what WorkspaceScreen mounts: Tasks' and Docs' column or page (Talk draws its own, ThreadInbox, into the
//   page's host).
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { EdgeColumn } from '../../../ui/patterns/EdgeColumn'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { Field } from '../../../ui/primitives/Field'
import { CloseIcon, GrowIcon, ShrinkIcon } from '../../../ui/primitives/hudIcons'
import { Button } from '../../../ui/primitives/Button'
import { DragLine } from '../../../ui/primitives/DragLine'
import { stopCanvas } from '../../../ui/foundation/canvasGuard'
import { useEscapeLayer } from '../../../ui/foundation/useEscapeLayer'
import { tokenPx } from '../../../styles/cssToken'
import { ink, RAGGED } from '../../../ui/foundation/ink'
import { DUR } from '../../../ui/foundation/motion'
import { onSheetEdges, sheetEdges } from '../../../ui/foundation/sheet'
import { isReducedMotion } from '../../../state/motion'
import { create } from 'zustand'
import { AnimatePresence } from 'motion/react'
import { closePlace, dragWidth, PLACE_NAME, setPage, usePlace, type Place } from './placeStore'
import { TasksPlace } from '../deck/TasksPlace'
import { DocsHeadTools, DocsPlace } from '../documents/DocsPlace'
import { usePageHost } from './pageHost'
import styles from './Places.module.css'


// The page on its way (D-457): `shown` from `full` until it has drawn back into its column (so what's in it stays while
// it leaves), `arrived` once it covers the window (the canvas under it is hidden from then).
const usePageWay = create<{ shown: boolean; arrived: boolean }>(() => ({ shown: false, arrived: false }))
// Whether the page is drawn: it is the page, or it's still drawing back. Talk reads it for what it draws into the host.
export function usePageShown(place: Place) {
  const page = usePlace((s) => s.open === place && s.page)
  const shown = usePageWay((s) => s.shown)
  const open = usePlace((s) => s.open === place)
  return page || (open && shown)
}

// Inside the page. Talk draws into the page's host from its own tree, so it says so itself (PageScope).
const InPage = createContext(false)
export const PageScope = ({ children }: { children: ReactNode }) => <InPage.Provider value>{children}</InPage.Provider>

// One head for every place (D-419): beside the canvas its name big, what it shows beside it (`after`), its own tools,
// then `full` and `×` at the right. As the page it has no band and no name (the breadcrumb ends with it, D-457): what
// it shows and its tools stand on the breadcrumb's row, at the right, over the HUD's bar, `beside the canvas` last.
export function PlaceHead({ place, after, tools }: { place: Place; after?: ReactNode; tools?: ReactNode }) {
  const page = usePlace((s) => s.open === place && s.page)
  const inPage = useContext(InPage)
  const lifted = useLifted()
  if (inPage)
    return page
      ? createPortal( // kit-ok: the page's row over the HUD's bar, which is the app's (D-457)
          <header className={styles.headBare} data-sheet data-lifted={lifted || undefined} data-reduced={isReducedMotion() || undefined} {...stopCanvas}>
            {after}
            <ButtonGroup>
              {tools}
              <Button icon onClick={() => setPage(false)} aria-label="beside the canvas" title="beside the canvas again">
                <ShrinkIcon />
              </Button>
            </ButtonGroup>
          </header>,
          document.body,
        )
      : null
  return (
    <header className={styles.head}>
      <h2 className={styles.title}>{PLACE_NAME[place]}</h2>
      {after}
      <ButtonGroup className={styles.tools}>
        {tools}
        <Button icon onClick={() => setPage(true)} aria-label="full" title="the whole window, as the canvas is">
          <GrowIcon />
        </Button>
        <Button icon aria-label={`Close ${PLACE_NAME[place]}`} title="close" onClick={closePlace}>
          <CloseIcon />
        </Button>
      </ButtonGroup>
    </header>
  )
}

// What's found in a place (D-419): one field under its head, the same in every place; Escape empties it.
// `onClose`: it's there only while asked for (Talk's): it takes the keyboard, and Escape puts it away.
export function PlaceFind({ value, onChange, label, onClose }: { value: string; onChange: (v: string) => void; label: string; onClose?: () => void }) {
  return (
    <div className={styles.find}>
      <Field size="sm" autoFocus={!!onClose} value={value} onChange={onChange} onEscape={() => (onChange(''), onClose?.())} label={label} placeholder={label.toLowerCase()} />
    </div>
  )
}

function PlaceColumn({ place, tools, head = true, children }: { place: Place; tools?: ReactNode; head?: boolean; children: ReactNode }) {
  const width = usePlace((s) => s.width)
  return (
    <EdgeColumn
      side="left"
      offset="var(--sheet-rail-w)"
      width={width ? `${width}px` : undefined}
      label={PLACE_NAME[place]}
      onClose={closePlace}
      className={styles.column}
      data-learn={`place-${place}`}
      data-off-space
      data-viewer-ok
    >
      <DragLine at="right" label={`${PLACE_NAME[place]}'s width`} onDrag={(e) => dragWidth(tokenPx('--sheet-rail-w'), e.clientX)} />
      {head && <PlaceHead place={place} tools={tools} />}
      {children}
    </EdgeColumn>
  )
}

// Something is docked on the right, so the main screen is a lifted sheet even with no place beside it.
function useLifted() {
  const [lifted, setLifted] = useState(sheetEdges().x1 > 0)
  useEffect(() => onSheetEdges((e) => setLifted(e.x1 > 0)), [])
  return lifted
}

function PlacePage({ place, head = true, tools, leaving, children }: { place: Place; head?: boolean; tools?: ReactNode; leaving: boolean; children: ReactNode }) {
  const box = useRef<HTMLElement>(null)
  // Escape steps back beside the canvas first (D-457); the column's own closes the place.
  useEscapeLayer(() => setPage(false), { root: box, on: !leaving })
  const lifted = useLifted()
  // The column it spreads from and draws back into, in its own px.
  const column = () => ({ x: tokenPx('--sheet-rail-w'), y: 0, w: usePlace.getState().width ?? tokenPx('--panel-w'), h: window.innerHeight })
  const [shade, setShade] = useState(!isReducedMotion())
  useLayoutEffect(() => {
    const el = box.current
    if (!el || isReducedMotion()) return void usePageWay.setState({ arrived: true })
    const raf = requestAnimationFrame(() => setShade(false))
    const stop = ink(el, column(), 'in', DUR.focusIn, RAGGED, () => usePageWay.setState({ arrived: true }))
    return () => (stop(), cancelAnimationFrame(raf))
    // On mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useLayoutEffect(() => {
    const el = box.current
    if (!leaving) return
    usePageWay.setState({ arrived: false })
    if (!el || isReducedMotion()) return void usePageWay.setState({ shown: false })
    setShade(true)
    return ink(el, column(), 'out', DUR.focusOut, RAGGED, () => usePageWay.setState({ shown: false }))
  }, [leaving])
  return (
    <InPage.Provider value>
    <section
      ref={box}
      {...stopCanvas}
      className={styles.page}
      data-shade={shade || undefined}
      data-lifted={lifted || undefined}
      data-sheet
      role="dialog" /* kit-ok: the page in the canvas's place (D-412): the canvas's keys and wheel step aside for it */
      aria-label={PLACE_NAME[place]}
      data-learn={`page-${place}`}
      data-off-space
      data-viewer-ok
    >
      {head && <PlaceHead place={place} tools={tools} />}
      <div className={styles.pageBody}>{children}</div>
    </section>
    </InPage.Provider>
  )
}

// The canvas while a place is the page: still there, unseen once the page covers it.
export function CanvasBehind({ children }: { children: ReactNode }) {
  const arrived = usePageWay((s) => s.arrived)
  const hidden = usePlace((s) => !!s.open && s.page) && arrived
  return (
    <div className={styles.behind} data-hidden={hidden || undefined} aria-hidden={hidden || undefined}>
      {children}
    </div>
  )
}

function TalkHost() {
  return <div ref={(el) => usePageHost.setState({ el })} className={styles.talkHost} />
}

export function Places({ editor }: { editor: boolean }) {
  const { open, page } = usePlace()
  // The page stays drawn while it draws back into its column.
  const shown = usePageWay((s) => s.shown)
  useLayoutEffect(() => {
    if (open && page) usePageWay.setState({ shown: true })
  }, [open, page])
  useEffect(() => {
    if (!open) usePageWay.setState({ shown: false, arrived: false })
  }, [open])
  // Said on the root while a place is open beside the canvas: on a narrow window the agent's closed orb steps aside
  // (Agent.module.css), as the column then reaches the window's right edge, its prompt under the orb.
  useEffect(() => {
    document.documentElement.toggleAttribute('data-place-beside', !!open && !page)
    return () => document.documentElement.removeAttribute('data-place-beside')
  }, [open, page])
  return (
    <>
      {open && (page || shown) && (
        <PlacePage key={open} place={open} head={open === 'docs'} leaving={!page}>
          {open === 'talk' ? <TalkHost /> : open === 'tasks' ? <TasksPlace page editor={editor} head={(tabs, tools) => <PlaceHead place="tasks" after={tabs} tools={tools} />} /> : <DocsPlace page />}
        </PlacePage>
      )}
      <AnimatePresence>
        {open === 'tasks' && !page && (
          <PlaceColumn key="tasks" place="tasks" head={false}>
            {/* Beside the canvas the tabs have no room in the head's row: their own row under it. */}
            <TasksPlace
              editor={editor}
              head={(tabs) => (
                <>
                  <PlaceHead place="tasks" />
                  <div className={styles.subRow}>{tabs}</div>
                </>
              )}
            />
          </PlaceColumn>
        )}
        {open === 'docs' && !page && (
          <PlaceColumn key="docs" place="docs" tools={<DocsHeadTools />}>
            <DocsPlace />
          </PlaceColumn>
        )}
      </AnimatePresence>
    </>
  )
}
