// A place beside the canvas, and a place as the page (D-412, D-516, docs/specs/shell.md, docs/specs/panels.md).
// - PlaceColumn: a column on the left ground, beside the spine (EdgeColumn, D-387, D-395): the place's name in
//   the head with `full` and `×`, its tools in the spine (D-524); its right edge dragged, past the middle of the window it's the page.
// - PlacePage: the place as the whole window, as the canvas is and a piece in focus. Its column's edge moves across and
//   pushes the canvas off, the list staying where it is, and what's open fills the room it leaves; back the same way.
//   Its tools are in the spine (SideNav). Escape back beside the canvas. The canvas stays mounted under it, hidden once
//   the edge has arrived (CanvasBehind), so its camera and selection are as they were.
// - PlaceSpread: what a page is made of, its list and the thing open.
// - Places: what WorkspaceScreen mounts: Tasks' and Docs' column or page (Talk draws its own, ThreadInbox, into the
//   page's host).
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { EdgeColumn } from '../../../ui/patterns/EdgeColumn'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { Field } from '../../../ui/primitives/Field'
import { CloseIcon, GrowIcon, ShrinkIcon } from '../../../ui/icons/icons'
import { Button } from '../../../ui/primitives/Button'
import { DragLine } from '../../../ui/primitives/DragLine'
import { stopCanvas } from '../../../ui/foundation/canvasGuard'
import { usePhone } from '../../../ui/foundation/phone'
import { useEscapeLayer } from '../../../ui/foundation/useEscapeLayer'
import { tokenPx } from '../../../styles/cssToken'
import { DUR } from '../../../ui/foundation/motion'
import { isReducedMotion } from '../../../state/motion'
import { create } from 'zustand'
import { AnimatePresence } from 'motion/react'
import { closePlace, dragList, dragPlace, dropPlace, keepList, PLACE_NAME, placeEdge, setPage, staysPage, usePlace, type Place } from './placeStore'
import { TasksPlace } from '../deck/TasksPlace'
import { docsPlace } from '../documents/documents.parts'
import { bundlesPlace } from '../bundles/bundles.parts'
import { PartView } from '../../../ui/patterns/PartView'
import { Soft } from '../../../ui/primitives/Soft'
import { usePageHost } from './pageHost'
import styles from './Places.module.css'


// The page on its way (D-516): which place is drawn as the page, from when it's asked for until its edge is back where
// it came from (so what's in it stays while it leaves), and `arrived` once it covers the window (the canvas under it is
// hidden from then). `from`: where its edge sets off, in screen px: its column's, else the spine's.
type Way = { shown: Place | null; arrived: boolean; from: number }
const usePageWay = create<Way>(() => ({ shown: null, arrived: false, from: 0 }))
// While the edge moves the root says so (`data-place-moving`): the column and its page take each other's place at once,
// so the one edge that travels is the page's (Sheet.module.css, EdgeColumn.module.css).
const moving = (on: boolean) => document.documentElement.toggleAttribute('data-place-moving', on)
// Heard before anything is drawn again: the width the column had, the sheet already told to take no time.
usePlace.subscribe((s, was) => {
  if (s.open && s.page && !(was.open && was.page)) {
    moving(true)
    usePageWay.setState({ shown: s.open, arrived: false, from: was.open ? tokenPx('--sheet-rail-w') + (was.width ?? tokenPx('--panel-w')) : tokenPx('--sheet-rail-w') })
  } else if (s.open && s.page) usePageWay.setState({ shown: s.open })
  else if (was.open && was.page && usePageWay.getState().shown) {
    moving(true)
    usePageWay.setState({ arrived: false })
  }
})
// Whether the page is drawn: it is the page, or its edge is still on its way back. Talk reads it for what it draws into
// the page's host.
export const usePageShown = (place: Place) => usePageWay((s) => s.shown === place)

// Inside the page. Talk draws into the page's host from its own tree, so it says so itself (PageScope).
const InPage = createContext(false)
export const PageScope = ({ children }: { children: ReactNode }) => <InPage.Provider value>{children}</InPage.Provider>

// One head for every place (D-419), the same beside the canvas and as the page (D-516): its name, what it shows beside
// it (`after`), then the arrows that make it the page or put it back beside the canvas, and `×`. Its own tools are in
// the spine either way (D-524, SideNav's PlaceTools). On a phone it's the whole screen: its tools on the HUD's bar, no
// arrows.
export function PlaceHead({ place, after }: { place: Place; after?: ReactNode }) {
  const page = useContext(InPage)
  const phone = usePhone()
  // The column and the page are two heads: the keyboard on one's arrows goes on to the other's.
  const arrows = useRef<HTMLButtonElement>(null)
  const asPage = usePlace((s) => s.page)
  useEffect(() => {
    if (asPage === page && document.activeElement?.closest('[data-place-arrows]')) arrows.current?.focus()
  }, [asPage, page])
  return (
    <header className={styles.head}>
      <h2 className={styles.title}>{PLACE_NAME[place]}</h2>
      {after}
      <ButtonGroup className={styles.tools}>
        {phone ? null : page ? (
          <Button icon ref={arrows} data-place-arrows onClick={() => setPage(false)} aria-label="beside the canvas" title="beside the canvas again">
            <ShrinkIcon />
          </Button>
        ) : (
          <Button icon ref={arrows} data-place-arrows onClick={() => setPage(true)} aria-label="full" title="the whole window, as the canvas is">
            <GrowIcon />
          </Button>
        )}
        <Button icon aria-label={`Close ${PLACE_NAME[place]}`} title="close" onClick={closePlace}>
          <CloseIcon />
        </Button>
      </ButtonGroup>
    </header>
  )
}

// A place as the page (D-516): what its column held stays where it was, at the left (`side`: the head, the find, the
// list), and beside it the one thing that's open, under its name (`title`). Their two heads are one line across the
// page, and the line between them runs from top to foot: dragged, the list is that wide on every page (a double-click: as
// it came). Too narrow for two, it shows the open thing (`picked`, which
// then brings its own way back) or the list.
export function PlaceSpread({ side, title, picked = true, children }: { side: ReactNode; title?: ReactNode; picked?: boolean; children: ReactNode }) {
  const list = usePlace((s) => s.list)
  const was = useRef<number | null>(null)
  const box = useRef<HTMLDivElement>(null)
  return (
    <div className={styles.spread} data-picked={picked || undefined} style={list ? ({ '--list-w': `${list}px` } as CSSProperties) : undefined}>
      <div ref={box} className={styles.side} data-ground>
        {side}
        <DragLine
          at="right"
          className={styles.listLine}
          label="The list's width"
          onStart={() => (was.current = usePlace.getState().list)}
          onDrag={(e) => box.current && dragList(e.clientX - box.current.getBoundingClientRect().left)}
          onEnd={(e) => (e.type === 'pointercancel' ? dragList(was.current) : keepList())}
          onDoubleClick={() => (dragList(null), keepList())}
        />
      </div>
      <div className={styles.main}>
        {/* With no title the thing open draws its own head there, as tall (a conversation's): the line is the page's. */}
        <header className={styles.mainHead}>{title}</header>
        {children}
      </div>
    </div>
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

// A column's right edge, dragged: it goes with the pointer, and let go past the middle of the window it's the page.
export function PlaceEdge({ place }: { place: Place }) {
  const was = useRef<number | null>(null)
  return (
    <DragLine
      at="right"
      label={`${PLACE_NAME[place]}'s width`}
      onStart={() => (was.current = usePlace.getState().width)}
      onDrag={(e) => dragPlace(e.clientX)}
      // Taken away by the system (a tablet's gesture), it's as it was.
      onEnd={(e) => (e.type === 'pointercancel' ? usePlace.setState({ width: was.current }) : dropPlace(e.clientX, was.current))}
    />
  )
}

function PlaceColumn({ place, head = true, children }: { place: Place; head?: boolean; children: ReactNode }) {
  const width = usePlace((s) => s.width)
  // Beside the canvas it gives way in a narrow window; as the page (the canvas pushed off on purpose) it never does.
  const page = usePlace((s) => s.page)
  return (
    <EdgeColumn
      side="left"
      offset="var(--sheet-rail-w)"
      width={width ? `${width}px` : undefined}
      label={PLACE_NAME[place]}
      onClose={closePlace}
      givesWay={!page}
      className={styles.column}
      data-learn={`place-${place}`}
      data-off-space
      data-viewer-ok
    >
      <PlaceEdge place={place} />
      {head && <PlaceHead place={place} />}
      {children}
    </EdgeColumn>
  )
}

function PlacePage({ place, children }: { place: Place; children: ReactNode }) {
  const box = useRef<HTMLElement>(null)
  const on = usePlace((s) => !!s.open && s.page)
  const arrived = usePageWay((s) => s.arrived)
  // Where the edge is, in screen px: what the page shows ends there, the canvas (its shadow on the page) starts there.
  const [edge, setEdge] = useState(() => (isReducedMotion() ? window.innerWidth : usePageWay.getState().from))
  const [held, setHeld] = useState(false)
  // Escape steps back beside the canvas first (D-457); the column's own closes the place.
  useEscapeLayer(() => setPage(false), { root: box, on })
  // The edge goes to the window's right, or back to the column's (closed from the page: the spine's).
  useLayoutEffect(() => {
    // Where it sets off from is laid out first, or it would start where it ends.
    void box.current?.offsetWidth
    setEdge(on ? window.innerWidth : usePlace.getState().open ? placeEdge() : tokenPx('--sheet-rail-w'))
    const there = () => {
      moving(false)
      usePageWay.setState(on ? { arrived: true } : { shown: null, arrived: false })
    }
    if (isReducedMotion()) return there()
    const t = setTimeout(there, DUR.slow)
    return () => clearTimeout(t)
  }, [on])
  useEffect(() => () => void moving(false), [])
  const still = arrived && !held
  return (
    <InPage.Provider value>
      <section
        ref={box}
        {...stopCanvas}
        className={styles.page}
        style={still ? undefined : { clipPath: `inset(0 calc(100vw - ${edge}px) 0 0)` }}
        data-held={held || undefined}
        data-leaving={on ? undefined : ''}
        data-sheet
        role="dialog" /* kit-ok: the page in the canvas's place (D-412): the canvas's keys and wheel step aside for it */
        aria-label={PLACE_NAME[place]}
        data-learn={`page-${place}`}
        data-off-space
        data-viewer-ok
      >
        <div className={styles.pageBody}>{children}</div>
        {/* The page's own edge, dragged back: past the middle of the window it's beside the canvas again. */}
        {on && (
          <DragLine
            at="right"
            className={styles.pageLine}
            label={`${PLACE_NAME[place]}, the whole window`}
            onStart={() => (moving(true), setHeld(true), usePageWay.setState({ arrived: false }))}
            onDrag={(e) => setEdge(e.clientX)}
            onEnd={(e) => {
              setHeld(false)
              if (e.type !== 'pointercancel' && !staysPage(e.clientX)) return dropPlace(e.clientX, null)
              setEdge(window.innerWidth)
              setTimeout(() => usePlace.getState().page && (moving(false), usePageWay.setState({ arrived: true })), DUR.slow)
            }}
          />
        )}
      </section>
      {!still && <div className={styles.push} style={{ transform: `translateX(${edge}px)` }} data-held={held || undefined} aria-hidden />}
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

// Docs' and Bundles' code comes when it's opened (D-458). As the page its head, with the way back, is there before it,
// and if it can't be fetched; beside the canvas the column has it.
function comingIn(place: Place, page?: boolean) {
  return (what: ReactNode) => {
    const room = <div className={styles.coming}>{what}</div>
    return page ? (
      <PlaceSpread side={<><PlaceHead place={place} />{room}</>} picked={false}>
        {null}
      </PlaceSpread>
    ) : (
      room
    )
  }
}
function Docs({ page }: { page?: boolean }) {
  return (
    <PartView of={docsPlace} shape={<Soft lines={6} />} around={comingIn('docs', page)}>
      {(m) => <m.DocsPlace page={page} />}
    </PartView>
  )
}
function Bundles({ page }: { page?: boolean }) {
  return (
    <PartView of={bundlesPlace} shape={<Soft lines={6} />} around={comingIn('bundles', page)}>
      {(m) => <m.BundlesPlace page={page} />}
    </PartView>
  )
}

export function Places({ editor }: { editor: boolean }) {
  const { open, page } = usePlace()
  // A window made as narrow as a phone's: the column is the whole screen there.
  const phone = usePhone()
  useEffect(() => void (phone && page && setPage(false)), [phone, page])
  // The page stays drawn while it draws back into its column.
  const shown = usePageWay((s) => s.shown)
  // Mounted with a place already the page (the address, a lesson's stage): it's there, nothing travels.
  useLayoutEffect(() => {
    const p = usePlace.getState()
    if (p.open && p.page && !usePageWay.getState().shown) usePageWay.setState({ shown: p.open, arrived: true, from: window.innerWidth })
    return () => usePageWay.setState({ shown: null, arrived: false })
  }, [])
  return (
    <>
      {shown && (
        <PlacePage place={shown}>
          {shown === 'talk' ? <TalkHost /> : shown === 'tasks' ? <TasksPlace page editor={editor} head={() => null} /> : shown === 'bundles' ? <Bundles page /> : <Docs page />}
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
          <PlaceColumn key="docs" place="docs">
            <Docs />
          </PlaceColumn>
        )}
        {open === 'bundles' && !page && (
          <PlaceColumn key="bundles" place="bundles">
            <Bundles />
          </PlaceColumn>
        )}
      </AnimatePresence>
    </>
  )
}
