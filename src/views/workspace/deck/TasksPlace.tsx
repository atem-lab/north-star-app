// Tasks as a place (D-412, docs/specs/shell.md): the canvas's decks, `mine` and `all · days` as tabs; under them a
// deck's real board (the tasks side view's Board: KanbanView with its dock), the tasks given to you (Mine), or every
// deck's days (Days). Beside the canvas, one at a time, each with its own dock, a find under the head.
// As the page (D-516) the decks, yours and every deck's days are the list at the left, under the place's head and its
// find; the one picked beside it, under its name: a deck's board fitted to its part and in its middle, one dock on the
// foot for how it's shown, its days a floor under it (time runs sideways, so do a board's columns), the line between
// them dragged; what it's linked to is the dock's name. A new task and the days are the spine's (TasksTools). A plane's linked deck opens here too (D-422).
import { flushSync } from 'react-dom'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { WithId } from '../../../data/hooks'
import type { Piece } from '../../../data/model'
import { MAIN, piecesOn } from '../../../data/canvases'
import { useWs, useWsNow } from '../canvas/context'
import { glidePlaneTo } from '../canvas/Beside'
import type { Card } from '../../../data/cards'
import { Label } from '../../../ui/primitives/Label'
import { DragLine } from '../../../ui/primitives/DragLine'
import { DaysIcon, PlusIcon } from '../../../ui/primitives/hudIcons'
import { FocusDock } from '../canvas/FocusDock'
import { LensSetup, LensTools } from '../canvas/pieceKinds'
import type { Task } from '../../../data/tasks'
import { usePhone } from '../../../ui/foundation/phone'
import { useCanvasView } from '../canvas/viewStore'
import { Tabs } from '../../../ui/primitives/Tabs'
import { SideList } from '../../../ui/patterns/SideList'
import { create } from 'zustand'
import { Button } from '../../../ui/primitives/Button'
import { Empty } from '../../../ui/primitives/Empty'
import { learn } from '../../../onboarding/events'
import { kanbanOf, useKanbanUi } from './Kanban'
import { NO_FILTER, setKanbanFilter, useKanbanFilter } from './kanbanFilter'
import { PlaceFind, PlaceHead, PlaceSpread } from '../places/Places'
import { setPage, usePlace } from '../places/placeStore'
import { Board, Days, DaysTools, deckTab, Mine, useDaysPiece } from './TasksSide'
import styles from './TasksPlace.module.css'
import { focusNow } from '../../../state/address'
import { tokenPx } from '../../../styles/cssToken'

type Tab = 'mine' | 'all' | string

// The box the parts are drawn in, measured.
function useBox() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    const ro = new ResizeObserver(read)
    ro.observe(el)
    read()
    return () => ro.disconnect()
  }, [])
  return { ref, ...size }
}

// The days' share of the page under a board, and how far the line between them goes.
// Until the line is dragged the days get what three of their rows need, never more than `auto` of the page.
const DAYS_SHARE = { start: 0.46, least: 0.28, most: 0.7, auto: 0.6 } // tokens-ok: shares of the page's height, not sizes
const DAYS_ROWS = 2 // tokens-ok: a count, not a size

// `head`: the place's head beside the canvas, given what goes in it (the tabs: one row, D-419).
export function TasksPlace({ page = false, editor, head }: { page?: boolean; editor: boolean; head: (tabs: ReactNode) => ReactNode }) {
  const { pieces, canvas, spots, canvases } = useWs()
  const now = useWsNow()
  // Every deck in the workspace (D-419: Tasks is the workspace's, as Talk and Docs are): this canvas's first, then the
  // others' by their canvas's order.
  const decks = useMemo(() => {
    const here = new Set(piecesOn(canvas, pieces, spots).map((p) => p.id))
    const order = (p: WithId<Piece>) => (here.has(p.id) ? -1 : (canvases.find((c) => c.id === (p.canvasId ?? MAIN))?.order ?? 0))
    return (pieces.filter((p) => p.kind === 'kanban') as WithId<Piece>[]).sort((a, b) => order(a) - order(b))
  }, [canvas, pieces, spots, canvases])
  // What a deck's tab says it's on: the plane it's linked to; another canvas's name.
  const onOf = (d: WithId<Piece>) => {
    if (d.stuckTo) return pieces.find((p) => p.id === d.stuckTo)?.name || 'a plane'
    const c = d.canvasId ?? MAIN
    return canvases.length > 1 && !piecesOn(canvas, pieces, spots).some((p) => p.id === d.id) ? canvases.find((x) => x.id === c)?.name : undefined
  }
  const taskDecks = decks.filter((d) => kanbanOf(d).holds !== 'cards')
  // The tab: asked for (a task's `show on…`, openTasks), else the first deck as the page and `mine` beside the canvas.
  const asked = usePlace((s) => s.tasks)
  const tab: Tab = asked?.tab ?? (page ? (decks[0]?.id ?? 'mine') : 'mine')
  // Opened from a plane (D-419, the old side view's `linked`): its deck, or every deck's days for its cards.
  const linked = asked?.linked ? pieces.find((p) => p.id === asked.linked) : undefined
  const setTab = (t: Tab) => usePlace.setState({ tasks: { tab: t, days: false, linked: linked && (t === 'all' || decks.find((d) => d.id === t)?.stuckTo === linked.id) ? linked.id : null } })
  const withDays = usePlace((s) => s.days)
  // The days' share of the page, under the board.
  const [share, setShare] = useState<number | null>(null)
  const [need, setNeed] = useState<number[]>([])
  const box = useBox()
  // Tasks' find (D-419): a deck's tasks through its filter's `text` (as its filter dock narrows it), mine's rows; as
  // the page every deck's days too, through their own filter.
  const [find, setFind] = useState('')
  // Its lesson, as the side view's was (onboarding: `side-view`).
  useEffect(() => learn('side-view'), [])
  const deck = decks.find((d) => d.id === tab)
  const filter = useKanbanFilter(deck?.id ?? '')
  useEffect(() => {
    useShownDeck.setState({ id: deck?.id ?? null })
  }, [deck?.id])
  const ofCards = !!deck && kanbanOf(deck).holds === 'cards'
  // The days shown with it: the deck's under its board, or every deck's.
  const days = useDaysPiece(deck && !ofCards ? deck : null, tab === 'all' ? (linked ?? null) : null)
  const daysFilter = useKanbanFilter(days.piece.id)
  useEffect(() => {
    if (deck && (filter.text ?? '') !== find) setKanbanFilter(deck.id, { ...filter, text: find || undefined })
    if (tab === 'all' && page && (daysFilter.text ?? '') !== find) setKanbanFilter(days.piece.id, { ...daysFilter, text: find || undefined })
    // Only when what's typed or what's shown changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [find, deck?.id, tab, page])
  const two = !!deck && !ofCards && withDays && page
  // As the page one filter narrows the board and its days: the days (their own strip, or a timeline linked to the
  // deck) take the deck's while they stand under it.
  const oneFilter = two
  useEffect(() => {
    if (!oneFilter) return
    setKanbanFilter(days.piece.id, filter)
    return () => setKanbanFilter(days.piece.id, NO_FILTER)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oneFilter, days.piece.id, filter])
  // The days' own room round their rows: the gap over them, the dock's room under (Days in TasksSide.tsx, Timeline.tsx).
  // As many whole rows as fit under the most they may take (up to DAYS_ROWS), so no room is left empty under them.
  const round = tokenPx('--space-4') + tokenPx('--control-xl') + tokenPx('--space-4')
  const fits = need.slice(0, DAYS_ROWS).filter((h) => h + round <= box.h * DAYS_SHARE.auto).at(-1)
  const wanted = fits !== undefined ? fits + round : need.length ? box.h * DAYS_SHARE.auto : box.h * DAYS_SHARE.start
  const daysH = !two ? 0 : Math.round(share !== null ? box.h * share : Math.min(box.h * DAYS_SHARE.auto, wanted))
  // A task or a card picked while its plane is in focus glides the plane to the card (as the side view did, D-300).
  const inFocus = () => !!linked && linked.kind === 'plane' && focusNow() === linked.id
  const onTask = (t: Task) => {
    const card = t.cardId ? now().cards.find((c) => c.id === t.cardId) : undefined
    if (card && linked && inFocus()) glidePlaneTo(card, linked.id, now().cards, now().places)
  }
  const onCard = (c: Card) => {
    useCanvasView.setState({ cardSelected: c.id, labelSelected: null })
    if (linked && inFocus()) glidePlaneTo(c, linked.id, now().cards, now().places)
  }
  // Beside the canvas a deck's days (from a plane's timeline, or its deck's `⇆ days`) take the column.
  const daysAlone = !page && !!deck && !ofCards && !!asked?.days
  const drag = (e: PointerEvent) => {
    const r = box.ref.current?.getBoundingClientRect()
    if (r) setShare(Math.min(DAYS_SHARE.most, Math.max(DAYS_SHARE.least, (r.bottom - e.clientY) / r.height)))
  }
  // Opened from a plane (D-419): what it's linked to, and the way back to every deck.
  const isLinked = !!linked && (tab === 'all' || deck?.stuckTo === linked.id)
  const unlink = (
    <Button onClick={() => usePlace.setState({ tasks: { tab, days: false, linked: null } })} title="every deck, as from the HUD">
      all decks
    </Button>
  )
  const tabs = (
    <div className={styles.tabs}>
      {decks.length > 0 && <Tabs className={styles.decks} label="Decks" value={deck ? tab : ''} onChange={setTab} options={decks.map((d, i) => deckTab(d, i, undefined, onOf(d)))} />}
      <Tabs className={styles.across} label="Across decks" value={deck ? '' : tab} onChange={setTab} options={[{ value: 'mine', label: 'mine' }, { value: 'all', label: 'all · days' }]} />
    </div>
  )
  const nameOf = (d: WithId<Piece>) => d.name || 'deck'
  // As the page: the same, as the list at its left.
  const list = (
    <SideList<Tab>
      label="Tasks"
      className={styles.pageList}
      current={deck ? deck.id : tab}
      onPick={setTab}
      groups={[
        { name: 'Across decks', items: [{ id: 'mine', label: 'Given to you' }, { id: 'all', label: 'Every deck, by day' }] },
        { name: 'Decks', items: decks.map((d) => ({ id: d.id, label: nameOf(d), note: onOf(d) ? `${d.stuckTo ? 'linked to' : 'on'} ${onOf(d)}` : undefined })) },
      ]}
    />
  )
  const area = { x: 0, y: 0, w: box.w, h: box.h }
  // The page's one dock (D-457), on the window's foot as a focus's: what's shown says what's in it. `mine` has none.
  const pageDock = page && decks.length > 0 && (deck || tab === 'all') && (
    <FocusDock
      label={deck ? 'Deck' : 'Days'}
      part={{ x: 0, w: box.w }}
      name={
        isLinked ? (
          <span className={styles.linkedName} title="only its cards' tasks">
            <span className={styles.linkedWord}>⇆ linked to</span> {linked.name || 'a plane'} <span className={styles.dim}>· its cards only</span>
          </span>
        ) : undefined
      }
    >
      {isLinked && unlink}
      {deck && <LensTools piece={deck} editor={editor} />}
      {(two || tab === 'all') && <DaysTools deck={deck ?? null} plane={tab === 'all' ? (linked ?? null) : null} editor={editor} filter={!oneFilter} compact={!!deck} />}
    </FocusDock>
  )
  // What the tab shows, in its box.
  const shown = (
      <div ref={box.ref} className={styles.area} data-page={page || undefined}>
        {box.w > 0 &&
          (page && !decks.length ? (
            <div className={styles.none}>
              <Empty>No deck yet. A deck holds tasks in columns; its days, and what’s given to you, show here.</Empty>
              {editor && (
                <Button tone="main" title="back beside the canvas, where a deck is made" onClick={() => (setPage(false), useKanbanUi.setState({ wizard: true }))}>
                  + deck…
                </Button>
              )}
            </div>
          ) : tab === 'mine' ? (
            <Mine decks={taskDecks} top={0} find={find} page={page}>
              {null}
            </Mine>
          ) : tab === 'all' ? (
            <Days key={`all:${linked?.id ?? ''}`} box={area} deck={null} plane={linked ?? null} editor={editor} onTask={onTask} dock={page ? false : null} page={page} />
          ) : deck && daysAlone ? (
            <Days key={`days:${deck.id}`} box={area} deck={deck} plane={null} editor={editor} onTask={onTask} dock={null} />
          ) : deck ? (
            <>
              <Board key={deck.id} box={{ ...area, h: box.h - daysH }} deck={deck} editor={editor} onTask={onTask} onCard={onCard} dock={page ? false : null} page={page} foot={!two} />
              {two && (
                <>
                  <DragLine at="y" style={{ top: box.h - daysH, left: 0 }} onDrag={drag} label="The deck and its days" />
                  <Days key={`days:${deck.id}`} box={{ x: 0, y: box.h - daysH, w: box.w, h: daysH }} deck={deck} plane={null} editor={editor} onTask={onTask} dock={false} page under onNeed={setNeed} />
                </>
              )}
            </>
          ) : (
            <Empty className={styles.none}>No deck yet: the canvas’s + makes one (deck…).</Empty>
          ))}
        {page && deck && <LensSetup piece={deck} editor={editor} />}
        {box.w > 0 && pageDock}
      </div>
  )
  if (page)
    return (
      <PlaceSpread
        side={
          <>
            <PlaceHead place="tasks" />
            {decks.length > 0 && <PlaceFind value={find} onChange={setFind} label={deck ? 'Find in this deck' : tab === 'all' ? 'Find in every deck' : 'Find in yours'} />}
            {list}
          </>
        }
        title={<h3 className={styles.pageTitle}>{deck ? nameOf(deck) : tab === 'all' ? 'Every deck, by day' : 'Given to you'}</h3>}
      >
        {shown}
      </PlaceSpread>
    )
  return (
    <>
      {head(tabs)}
      {isLinked && (
        <div className={styles.linked}>
          <span>
            <Label className={styles.linkedWord}>⇆ linked to</Label> <b>{linked.name || 'a plane'}</b> <span className={styles.dim}>· its cards only</span>
          </span>
          {unlink}
        </div>
      )}
      {tab !== 'all' && !daysAlone && <PlaceFind value={find} onChange={setFind} label="Find in Tasks" />}
      {shown}
    </>
  )
}

// Tasks' actions in the spine (SideNav, D-516, D-524): a new task in the deck shown, typed in its first column, as that
// column's own `+ add a task` (with yours or every deck's days shown, the first deck comes up for it); and the deck's
// days, under its board as the page, in its place beside the canvas.
export function TasksTools({ editor }: { editor: boolean }) {
  const { pieces } = useWs()
  const asked = usePlace((s) => s.tasks)
  const page = usePlace((s) => s.page)
  const under = usePlace((s) => s.days)
  const phone = usePhone()
  // With nothing picked the page shows the first deck, as TasksPlace does; which one it is only that knows.
  const shown = useShownDeck((s) => s.id)
  const deck = pieces.find((p) => p.id === (shown ?? asked?.tab))
  const ofTasks = (p: Piece) => kanbanOf(p).holds !== 'cards'
  const into = deck ?? pieces.find((p) => p.kind === 'kanban' && ofTasks(p))
  if (!into || !ofTasks(into)) return null
  const first = kanbanOf(into).cols[0]
  const days = page ? under : !!asked?.days
  const newTask = () => {
    // Drawn before its field is asked for: a board coming or going puts away what was being added.
    if (!deck || (!page && days)) flushSync(() => usePlace.setState({ tasks: { tab: into.id, days: false, linked: deck ? asked?.linked : null } }))
    useKanbanUi.setState({ adding: `${first.id}|` })
  }
  return (
    <>
      {editor && first && (
        <Button icon size="md" word="New task" label="New task" title={`a new task in ${first.name}`} onClick={newTask}>
          <PlusIcon />
        </Button>
      )}
      {/* On a phone a deck's days never stand under it: `all · days` has them. */}
      {!phone && deck && (
        <Button
          icon
          size="md"
          word="Days"
          label="Days"
          pressed={days}
          title={days ? 'close its days' : page ? 'its days under it' : 'its days'}
          onClick={() => usePlace.setState(page ? { days: !days } : { tasks: { tab: deck.id, days: !days, linked: asked?.linked } })}
        >
          <DaysIcon />
        </Button>
      )}
    </>
  )
}
// The deck Tasks shows, for its tools in the spine.
const useShownDeck = create<{ id: string | null }>(() => ({ id: null }))
