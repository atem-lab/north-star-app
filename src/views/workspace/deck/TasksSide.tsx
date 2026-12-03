// Tasks' parts (D-412, D-419): a deck's board and its days (BoardAndDays, Board, Days), the tasks given to you (Mine)
// and a deck as a tab (deckTab), drawn in Tasks (TasksPlace.tsx). They were the tasks side view's (D-300), gone with
// D-419: a plane's linked deck and a deck's days open in Tasks now. A deck's board and its days are each a view of
// their own (as beside a plane), with a dock at their part's foot.
// As the page (D-457) they stand as a deck in focus does: the board fitted to its part and in its middle, its days a
// floor under it across the window, mine a column at a reading width; one dock for the page, which Tasks draws
// (`dock={false}` here).
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '../../../data/auth'
import { piecesOn } from '../../../data/canvases'
import type { WithId } from '../../../data/hooks'
import type { Piece } from '../../../data/model'
import type { Card } from '../../../data/cards'
import { finished, overdue, timelineOf, type Task } from '../../../data/tasks'
import { markTasksSeen, useReads } from '../../../data/threads'
import type { Bounds, PlaneCam } from '../../../state/canvasView'
import { useWs } from '../canvas/context'
import { usePaneView } from '../canvas/Beside'
import { K, kanbanBounds, KanbanView, kanbanOf, selectTask, useKanbanUi } from './Kanban'
import { dueText } from '../../../model/tasks'
import { leadingNumber } from '../../../model/words'
import { KanbanFilterDock } from './KanbanFilterDock'
import { LensSetup, LensTools } from '../canvas/pieceKinds'
import { T, timelineBounds, TimelineDockTools, TimelineRowsMenu, TimelineView, WeekTools } from './Timeline'
import { FocusDock } from '../canvas/FocusDock'
import pane from '../canvas/Beside.module.css'
import styles from './TasksSide.module.css'
import { Empty } from '../../../ui/primitives/Empty'
import { Num, Rule } from '../../../ui/primitives/Rule'
import { tokenPx } from '../../../styles/cssToken'
import { wheelStep, zoomAt } from '../../../ui/foundation/feel'

// A deck as a tab (D-300; Tasks' too, D-412): its number, its name, `⇆` when it's linked to a plane, what it counts.
// `on`: what it's on, said after it (Tasks, D-419: the plane it's linked to, the canvas it's on when that's another).
export const deckTab = (d: WithId<Piece>, i: number, count?: ReactNode, on?: string) => ({
  value: d.id,
  title: [d.name || 'deck', on].filter(Boolean).join(' · '),
  count,
  label: (
    <>
      {/* One number: the deck's own when its name leads with one (`05 Launch`), else its place in the row. */}
      <Num n={leadingNumber(d.name ?? '')?.num ?? i + 1} /> <span className={styles.tabName}>{leadingNumber(d.name ?? '')?.rest || d.name || 'deck'}</span>
      {d.stuckTo && (
        <span className={styles.link} title="linked to a plane: only its cards' tasks">
          {' '}⇆
        </span>
      )}
      {on && <span className={styles.tabOn}> {on}</span>}
    </>
  ),
})

// `dock`: what its dock holds besides its own tools; `false`, no dock of its own (the page has one for all of it).
type PartProps = { box: Bounds; editor: boolean; onTask: (t: Task) => void; dock: ReactNode | false }

// The least a board is shown at as the page: under it its words are too small, so it's cut and dragged instead.
const PAGE_ZOOM_LEAST = 0.7 // tokens-ok: a zoom, not a size
// The room a dock on the foot takes (as a timeline keeps for its own, Timeline.tsx).
const dockRoom = () => tokenPx('--control-xl') + tokenPx('--space-4')

// Where a board stands as the page (D-457), as a deck in focus does: all of it in its part, its columns in the middle,
// never bigger than its own size. One too big for that even at the least zoom starts at the top left, the rest dragged to.
// `foot`: the page's dock stands on this part's foot.
function pageFit(content: Bounds, box: Bounds, cols: number, foot: boolean): PlaneCam {
  const [side, top] = [tokenPx('--space-12'), tokenPx('--space-6')]
  const under = foot ? dockRoom() : top
  // A deck of tasks is as wide as its columns and the `+ column` after them: what it measured counts its SOON band
  // too when it shows (a focus fits it by the same guess, Kanban.tsx kanbanBounds).
  const lead = cols ? tokenPx('--space-4') : 0
  const colsW = cols ? cols * (K.col + K.gap) - K.gap : content.w
  const w = cols ? lead + cols * (K.col + K.gap) + K.add + lead : content.w
  const zoom = Math.max(PAGE_ZOOM_LEAST, Math.min(1, (box.w - 2 * side) / Math.max(1, w), (box.h - top - under) / Math.max(1, content.h)))
  // Its columns' middle is the part's (the `+ column` hangs out to the right), while all of it still fits; one too
  // wide starts at the left gutter.
  const byCols = (box.w - colsW * zoom) / 2 - lead * zoom
  const whole = (box.w - w * zoom) / 2
  const ox = Math.max(Math.min(side, whole), byCols + w * zoom <= box.w - lead ? byCols : whole)
  const free = box.h - top - under - content.h * zoom
  return { zoom, ox: ox - content.x * zoom, oy: top + Math.max(0, free / 2) - content.y * zoom }
}

// A deck's board in a view of its own (as beside a plane), its dock with what it does. `page`: fitted as the page is.
export function Board({ box, deck, editor, onTask, onCard, dock, close, page = false, foot = false }: PartProps & { deck: WithId<Piece>; onCard: (c: Card) => void; close?: ReactNode; page?: boolean; foot?: boolean }) {
  const { tasks } = useWs()
  const guess = kanbanBounds(deck, tasks)
  const { el, view, setView, pan } = usePaneView(guess, box, true, 0.85)
  // As the page, how tall this board came out, read off what's drawn here (the part holds the layer, the world, then
  // the board). Not the size kept for fit (useKanbanSizes): the deck's picture on the canvas writes there too, a
  // little shorter (no `+ add a task`).
  const [tall, setTall] = useState(0)
  useLayoutEffect(() => {
    const board = page ? el.current?.firstElementChild?.firstElementChild?.firstElementChild : null
    if (!(board instanceof HTMLElement)) return
    const read = () => setTall(board.offsetHeight)
    const ro = new ResizeObserver(read)
    ro.observe(board)
    read()
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, deck.id])
  const content = tall ? { ...guess, h: tall } : guess
  // Fitted when its part changes, and once more when it has been drawn and measured (till then its size is a guess).
  // Never as its tasks change: a board that moved under a title being typed would be worse than one a little off its
  // middle.
  // Once the person has zoomed or moved it themselves, it stays as they left it (the line dragged, its days opened or
  // closed): fitted again only for another deck (Tasks keys it by the deck).
  const cols = kanbanOf(deck).holds === 'cards' ? 0 : kanbanOf(deck).cols.length
  const fit = useRef<PlaneCam | null>(null)
  const same = (a: PlaneCam, b: PlaneCam) => Math.abs(a.zoom - b.zoom) < 0.001 && Math.abs(a.ox - b.ox) < 0.5 && Math.abs(a.oy - b.oy) < 0.5 // tokens-ok: a float's and half a px's slack
  // Its fit has been drawn (so a view that differs from it since is the person's, not the pane's first guess).
  const drawn = useRef(false)
  if (fit.current && same(view, fit.current)) drawn.current = true
  useLayoutEffect(() => {
    if (!page || box.w <= 0) return
    const byHand = !!fit.current && drawn.current && !same(view, fit.current)
    // The pane's own fit ran just before this (usePaneView): what the person had is put back over it.
    if (byHand) return setView(view)
    fit.current = pageFit(content, box, cols, foot)
    drawn.current = false
    setView(fit.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, box.w, box.h, foot, tall > 0, cols])
  // As the page the wheel zooms it round the pointer, as in a focus: the pane's own wheel (usePaneView) leaves a
  // dialog's wheel alone, and the page is one.
  const viewNow = useRef(view)
  viewNow.current = view
  useEffect(() => {
    const node = el.current
    if (!page || !node) return
    const zoomBy = (e: WheelEvent) => {
      // A menu or a list of its own over it keeps its wheel.
      if (node.contains((e.target as HTMLElement).closest('[role=menu], [data-scrolls]'))) return
      e.preventDefault()
      const { zoom: from, ox, oy } = viewNow.current
      const at = node.getBoundingClientRect()
      const to = wheelStep(from, e)
      const [x, y] = zoomAt(from, to, [e.clientX - at.left, e.clientY - at.top], [ox, oy])
      setView({ zoom: to, ox: x, oy: y })
    }
    node.addEventListener('wheel', zoomBy, { passive: false })
    return () => node.removeEventListener('wheel', zoomBy)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page])
  // Where the part cuts it (more of it that way, dragged to): that edge fades, so a cut never reads as its end.
  const w = cols ? cols * (K.col + K.gap) + K.add : content.w
  const more = !page
    ? undefined
    : [view.oy + content.y * view.zoom < -1 && 'up', view.oy + (content.y + content.h) * view.zoom > box.h + 1 && 'down', view.ox + content.x * view.zoom < -1 && 'left', view.ox + (content.x + w) * view.zoom > box.w + 1 && 'right'].filter(Boolean).join(' ') || undefined
  return (
    <div ref={el} className={styles.part} data-page={page || undefined} data-more={more} style={{ left: box.x, top: box.y, width: box.w, height: box.h }} onPointerDown={pan}>
      <KanbanView piece={deck} view={view} live editor={editor} onTask={onTask} onCard={onCard} soon={page ? (foot ? 'inside' : 'hide') : undefined} />
      {dock !== false && (
        <>
          <LensSetup piece={deck} editor={editor} />
          {/* At its own part's middle (D-419): left to the sheet's, it slid off a narrow part (the Tasks column). */}
          <FocusDock label="Deck" name={<Name deck={deck} />} part={{ x: 0, w: box.w }}>
            {dock}
            <LensTools piece={deck} editor={editor} />
            {close}
          </FocusDock>
        </>
      )}
    </div>
  )
}

// The days of a deck, or of every deck (`deck` null): the timeline linked to it, else one of its own here (rows by
// who). Every deck's: the timeline stuck to `plane` when there's one (a plane with no deck, D-300), else one of its own
// (rows by deck). `pool`: the tasks its filter counts.
export function useDaysPiece(deck: WithId<Piece> | null, plane: WithId<Piece> | null) {
  const { pieces, tasks, canvas, spots } = useWs()
  // A deck's timeline, linked to it or through its plane; a plane's, linked to it (a plane with no deck).
  const linked = deck ? timelineOf(deck.id, pieces) : plane ? pieces.find((p) => p.kind === 'timeline' && p.stuckTo === plane.id) : undefined
  // Not stored: a timeline with no piece, its weeks and filter kept under its own key.
  // ALL · DAYS keeps to this canvas's decks, as the tabs do (`only`).
  const onCanvas = useMemo(() => piecesOn(canvas, pieces, spots).filter((p) => p.kind === 'kanban').map((p) => p.id), [canvas, pieces, spots])
  const onKey = onCanvas.join()
  const own = useMemo(
    () => ({ id: deck ? `tasks-side:${deck.id}` : 'tasks-side:all', kind: 'timeline', x: 0, y: 0, w: 0, h: 0, createdAt: 0, updatedAt: 0, ...(deck ? { stuckTo: deck.id, timeline: { rows: 'assignee' } } : { only: onCanvas }) }) as WithId<Piece>,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deck?.id, onKey],
  )
  const pool = useMemo(() => tasks.filter((t) => (deck ? t.pieceId === deck.id : onCanvas.includes(t.pieceId))), [tasks, onCanvas, deck])
  return { piece: linked ?? own, linked, pool }
}

// Its tools in a dock: a linked timeline's own; else its filter (not `filter={false}`: the page's deck has one for
// both) and its scale and weeks.
export function DaysTools({ deck, plane, editor, filter = true, compact = true }: { deck: WithId<Piece> | null; plane: WithId<Piece> | null; editor: boolean; filter?: boolean; compact?: boolean }) {
  const { piece, linked, pool } = useDaysPiece(deck, plane)
  // `filter` off (the page's one filter is the deck's, which the days take): a linked timeline keeps its rows and days.
  if (linked && filter) return <TimelineDockTools piece={linked} editor={editor} compact={compact} />
  if (linked)
    return (
      <>
        <TimelineRowsMenu piece={linked} editor={editor} />
        <WeekTools piece={linked} compact={compact} />
      </>
    )
  return (
    <>
      {filter && <KanbanFilterDock piece={piece} pool={pool} />}
      <WeekTools piece={piece} compact={compact} />
    </>
  )
}

// A deck's days, or every deck's, in a view of their own. `page`: as the page the strip starts at the page's gutters;
// `under`: under a board, at its part's top, close to the line between them, whole rows only (`onNeed`: how tall it
// must be for one row, two, three…, for Tasks to give it its share); else (every deck's) it has the window and
// stands in its middle, as a timeline in focus does (D-314).
export function Days({ box, deck, plane, editor, onTask, dock, page = false, under = false, onNeed }: PartProps & { deck: WithId<Piece> | null; plane: WithId<Piece> | null; page?: boolean; under?: boolean; onNeed?: (heights: number[]) => void }) {
  const { pieces, tasks, cards } = useWs()
  const { piece } = useDaysPiece(deck, plane)
  const span = page && !under ? undefined : T.besideDays
  const { el, view, setView, pan } = usePaneView(timelineBounds(piece, pieces, tasks, cards, T.besideDays), box, true)
  useLayoutEffect(() => {
    if (page && box.w > 0) setView({ zoom: 1, ox: tokenPx('--space-12'), oy: tokenPx(under ? '--space-4' : '--space-6') })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, under, box.w, box.h])
  return (
    <div ref={el} className={styles.part} data-page={page || undefined} style={{ left: box.x, top: box.y, width: box.w, height: box.h }} onPointerDown={pan}>
      <TimelineView piece={piece} view={view} live editor={editor} onTask={onTask} span={span} whole={page && under} onNeed={onNeed} />
      {dock !== false && (
        <FocusDock label="Days" name={<span className={pane.kind}>{deck ? 'days' : 'all · days'}</span>} part={{ x: 0, w: box.w }}>
          <DaysTools deck={deck} plane={plane} editor={editor} />
          {dock}
        </FocusDock>
      )}
    </div>
  )
}

const Name = ({ deck }: { deck: WithId<Piece> }) => (
  <>
    <span className={pane.kind}>deck</span>
    {deck.name ? ` · ${deck.name}` : ''}
  </>
)

// Tasks given to you, not finished, across this canvas's decks, by deck; the new ones (given by someone else since you
// last looked) marked `●`, and seen once shown. A row picks its task: its panel opens here, nothing else moves.
// `find`: only the tasks whose title has it (Tasks' find, D-419).
// `page`: as the page (D-457) a column at a reading width in the window's middle, and no dock (it would hold nothing).
export function Mine({ decks, top, find = '', page = false, children }: { decks: WithId<Piece>[]; top: number; find?: string; page?: boolean; children: ReactNode }) {
  const { wid, tasks, pieces } = useWs()
  const { user } = useAuth()
  const me = user?.id ?? null
  const lookedAt = useReads(wid, me).data?.tasks ?? 0
  // New: given by someone else since you last looked. Shown, they're seen (your read mark moves on), but stay marked
  // while it's shown: `held` keeps when you'd looked before. Only once the mark has held still a moment: the first one
  // read can be the cache's, empty, before the real one.
  const [held, setHeld] = useState<number | null>(null)
  const since = held ?? lookedAt
  const isNew = (t: Task) => (t.givenAt ?? 0) > since && t.givenBy !== me
  const k = find.trim().toLowerCase()
  const mine = tasks.filter((t) => me && t.assignee === me && !finished(t, pieces) && (!k || t.title.toLowerCase().includes(k)))
  const fresh = mine.some((t) => (t.givenAt ?? 0) > lookedAt && t.givenBy !== me)
  useEffect(() => {
    if (!fresh) return
    const id = setTimeout(() => {
      setHeld((h) => h ?? lookedAt)
      void markTasksSeen(wid)
    }, 600)
    return () => clearTimeout(id)
  }, [fresh, lookedAt, wid])
  const picked = useKanbanUi((s) => s.selected?.task ?? null)
  const colOf = (d: WithId<Piece>, t: Task) => kanbanOf(d).cols.find((c) => c.id === t.col)?.name
  const groups = decks.map((d) => ({ d, list: mine.filter((t) => t.pieceId === d.id).sort((a, b) => Number(isNew(b)) - Number(isNew(a)) || (a.due ?? '9999').localeCompare(b.due ?? '9999') || a.createdAt - b.createdAt) })).filter((g) => g.list.length)
  return (
    <div className={styles.part} data-page={page || undefined} style={{ left: 0, right: 0, top, bottom: 0 }}>
      <div className={styles.mine} data-scrolls>
        <div className={styles.mineIn}>
        {!groups.length && (
          <Empty className={styles.none}>
            nothing given to you{decks.length ? '' : ': no deck yet'}
          </Empty>
        )}
        {groups.map(({ d, list }) => (
          <section key={d.id} className={styles.group} aria-label={d.name || 'deck'}>
            <Rule className={styles.groupHead} n={leadingNumber(d.name ?? '')?.num ?? decks.indexOf(d) + 1} name={leadingNumber(d.name ?? '')?.rest || d.name || 'deck'} count={list.length} countAt="end" />
            {list.map((t) => {
              const late = overdue(t, false)
              return (
                <button /* kit-ok: a task's whole row (mark, title, due) that picks it */ key={t.id} className={styles.row} aria-pressed={picked === t.id} onClick={() => selectTask(d.id, t.id)}>
                  <span className={isNew(t) ? styles.new : styles.dim}>{isNew(t) ? '●' : '☐'}</span>
                  <span className={styles.title}>{t.title}</span>
                  <span className={late ? styles.late : styles.dim}>{t.due ? `${late ? 'was due ' : ''}${dueText(t.due)}` : '—'}</span>
                  <span className={`${styles.dim} ${styles.col}`}>{colOf(d, t)}</span>
                </button>
              )
            })}
          </section>
        ))}
        </div>
      </div>
      {!page && (
        <FocusDock label="Mine" name={<span className={pane.kind}>mine</span>}>
          {children}
        </FocusDock>
      )}
    </div>
  )
}
