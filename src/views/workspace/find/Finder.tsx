// The finder (D-236): ⌘F, or the side nav's compass, anywhere in a workspace. A prompt in the middle of the screen
// (the menus' look and parts, D-222, D-350: its rows a PromptList, its frame the prompt's): `> what's typed`,
// `[here | this canvas | everywhere]` (those there are, D-302), `Aa W .*`. Opened empty it's only that line,
// in the middle; typed into, it opens out to its matches, grouped by where they are, and the preview of the one picked
// (what the screen shows once you're there), gliding as it grows so it stays in the middle. ↓ with nothing typed lists
// the places (go to, D-196). ↑ ↓ pick, Enter goes, Tab steps the scopes, alt C W X the switches, Escape closes.
// Something on another canvas (D-302) goes there first: the canvas builds, then the view goes on as it would.
import { PIECE_GLYPH } from '../canvas/glyphs'
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { canvasPath } from '../../../app/paths'
import { canvasTextOn, piecesOn } from '../../../data/canvases'
import { create } from 'zustand'
import type { WithId } from '../../../data/hooks'
import type { Doc, DocBody } from '../../../data/documents'
import { useDocBody } from '../../../data/documents'
import { CANVAS } from '../../../data/labels'
import { useAuth } from '../../../data/auth'
import { KIND_NAME, kindOfPiece } from '../../../data/pieces'
import { useCanvasView } from '../canvas/viewStore'
import { useWs, useWsNow, type WorkspaceCtx } from '../canvas/context'
import { closeFinder, findGo, matcherOf, matchesIn, openFinder, setScope, useFind, useMatcher, type FindScope } from './find'
import { aloneGroups, findGroups, folded, type Dest, type Group, type Row } from './findIndex'
import { goToTask } from '../deck/Kanban'
import { findWindow } from './find.parts'
import { PartView } from '../../../ui/patterns/PartView'
import { placesIn } from '../canvas/goTo'
import { shownPieces } from '../canvas/shownBox'
import { useFieldText, useTableUi } from '../table/Table'
import { useDocUi } from '../documents/Documents'
import { TargetIcon } from '../../../ui/primitives/hudIcons'
import { NOT_FETCHED } from '../../../state/reload'
import { useWork } from '../../../state/work'

// A match on another canvas (D-302), waiting for that canvas to be shown.
// Given up after a few seconds (that canvas never came: deleted on the way).
let waiting: Row | null = null
let waitingSince = 0
const WAIT_MS = 4000

// The window's code on its way (find.parts.ts, D-495): the compass works meanwhile (FinderTool).
export const useFinderComing = create<boolean>(() => false)

export function Finder() {
  const open = useFind((s) => s.open)
  const { canvas } = useWs()
  const now = useWsNow()
  // Opened before its window's code is here: fetched, the compass at work; if it can't come, the finder closes and
  // the foot says why (D-453).
  useEffect(() => {
    if (!open || findWindow.now()) return
    useFinderComing.setState(true, true)
    findWindow
      .load()
      .catch(() => {
        closeFinder()
        const work = useWork.getState()
        work.end(work.start('Opening the finder'), 'ill', 'The finder didn’t open', NOT_FETCHED)
      })
      .finally(() => useFinderComing.setState(false, true))
  }, [open])
  // The canvas asked for is shown (and its pieces drawn): on to the match.
  useEffect(() => {
    const row = waiting
    if (row && performance.now() - waitingSince > WAIT_MS) waiting = null
    if (!row || !waiting || row.dest.canvas !== canvas) return
    waiting = null
    const raf = requestAnimationFrame(() => goRow(row, now()))
    return () => cancelAnimationFrame(raf)
  }, [canvas, now])
  // ⌘F (ctrl F) anywhere in the workspace is the finder's, never the browser's.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        openFinder()
        useFinderUi.setState((s) => ({ summoned: s.summoned + 1 }))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return open ? <Panel /> : null
}

// ⌘F again while it's open: the field takes the keys again, what's typed selected. Documents' text read while it's open.
const useFinderUi = create<{ summoned: number }>(() => ({ summoned: 0 }))
const useBodies = create<Record<string, DocBody>>(() => ({}))

function Panel() {
  const ws = useWs()
  const { user } = useAuth()
  const [params] = useSearchParams()
  const here = params.get('focus') ?? CANVAS
  const query = useFind((s) => s.query)
  const opts = useFind((s) => s.opts)
  const asked = useFind((s) => s.scope)
  const re = useMatcher()
  const navigate = useNavigate()
  // The scopes there are (D-302): `here` only in a focus (out of one it's the canvas), `everywhere` only with more
  // than one canvas; one alone isn't shown.
  const several = ws.canvases.length > 1
  const scopes: FindScope[] = [...(here !== CANVAS ? ['here' as const] : []), 'canvas', ...(several ? ['everywhere' as const] : [])]
  const scope: FindScope = scopes.includes(asked) ? asked : 'canvas'
  const size = useCanvasView((s) => s.size)
  const fieldText = useFieldText()
  // Documents' text comes in one by one: looked through again once they're in, not on each.
  const bodies = useDeferredValue(useBodies())
  // What's typed is looked for once typing pauses (a workspace's every page and cell takes a moment), the field
  // answering every key meanwhile; `searching…` shows until then.
  const [settled, setSettled] = useState(query)
  useEffect(() => {
    if (!query) return setSettled('')
    const t = setTimeout(() => setSettled(query), SETTLE_MS)
    return () => clearTimeout(t)
  }, [query])
  // Looked through behind the field (React draws what's typed first, then this).
  const looking = useDeferredValue(settled)
  const found = useMemo(() => matcherOf(looking, opts), [looking, opts])
  const searching = !!query && (settled !== query || looking !== settled)
  const field = useRef<HTMLInputElement | HTMLTextAreaElement>(null)
  const summoned = useFinderUi((s) => s.summoned)
  // With nothing typed it's go to (D-196): the places, a plane's own folded under it until opened (D-200).
  const going = !query && !looking

  useEffect(() => {
    field.current?.focus()
    field.current?.select()
  }, [summoned])

  // What the tables, matrices and lists hold, kept until their data changes.
  // `places`: a table's rows and a matrix's axes read which planes a card is on (isOnPlane).
  const held = useMemo(() => new Map(), [ws.pieces, ws.cards, ws.listRows, ws.places, ws.cells, ws.documents, fieldText, user?.id])
  const groups: Group[] = useMemo(() => {
    if (going) {
      const places = placesIn(here, shownPieces(piecesOn(ws.canvas, ws.pieces, ws.spots), ws.cards, ws.listRows), ws.labels.filter((l) => l.pieceId !== CANVAS || canvasTextOn(ws.canvas)(l)), ws.workspace.name)
      if (!places.length) return []
      return [
        {
          space: 'places',
          title: here === CANVAS ? 'go to · on the canvas' : 'go to · in the plane',
          glyph: TARGET,
          count: places.length,
          // Every place, a plane's own under it (D-495: the list is grouped by piece, nothing to unfold).
          rows: places.map((p): Row => {
            return {
              id: `${p.space}:${p.id}`,
              glyph: p.glyph,
              text: p.label,
              hint: '',
              indent: p.inside,
              dest: { kind: 'place', place: p, target: { kind: 'space', space: p.space, k: 0 } },
            }
          }),
        },
      ]
    }
    if (!(found instanceof RegExp)) return []
    const re = found
    // The canvas shown, or every canvas, the one shown first (D-302); another's groups say which it is, and their
    // matches go there first.
    const looked = scope === 'everywhere' ? [ws.canvas, ...ws.canvases.map((c) => c.id).filter((c) => c !== ws.canvas)] : [ws.canvas]
    const all: Group[] = []
    const named: { row: Row; canvas: string }[] = []
    for (const c of looked) {
      const pieces = piecesOn(c, ws.pieces, ws.spots)
      const labels = ws.labels.filter((l) => l.pieceId !== CANVAS || canvasTextOn(c)(l))
      const other = c !== ws.canvas
      const name = ws.canvases.find((x) => x.id === c)?.name ?? ''
      const tag = (r: Row): Row => (other ? { ...r, id: `${c}:${r.id}`, dest: { ...r.dest, canvas: c } } : r)
      const groups = findGroups(
        { pieces, cards: ws.cards, places: ws.places, labels, cells: ws.cells, tasks: ws.tasks, documents: ws.documents, bodies, workspace: ws.workspace, me: user?.id, fieldText, room: size, held, listRows: ws.listRows },
        re,
        here,
      )
      for (const g of groups) all.push(other ? { ...g, space: `${c}:${g.space}`, title: `${name} / ${g.title}`, rows: g.rows.map(tag) } : g)
      // Pieces by their names, as places, first.
      for (const p of shownPieces(pieces, ws.cards, ws.listRows)) {
        if (!p.name || !matchesIn(p.name, re, 1).length) continue
        const kind = kindOfPiece(p)
        const place = { id: p.id, space: CANVAS, label: p.name, glyph: PIECE_GLYPH[kind], box: p, whole: true }
        const row: Row = { id: `piece:${p.id}`, glyph: TARGET, text: p.name, hint: other ? `${KIND_NAME[kind]} · ${name}` : KIND_NAME[kind], dest: { kind: 'place', place, target: { kind: 'space', space: CANVAS, key: `${kind === 'plane' ? 'plane' : kind}:${p.id}`, k: 0 } } }
        named.push({ row: tag(row), canvas: c })
      }
    }
    const places: Group[] = named.length ? [{ space: 'places', title: 'places', glyph: TARGET, count: named.length, rows: named.map((n) => n.row) }] : []
    return [...places, ...aloneGroups(ws.documents, ws.pieces, bodies, re, user?.id), ...(scope === 'here' ? folded(all, here) : all)]
  }, [going, found, scope, here, ws.pieces, ws.spots, ws.places, ws.cards, ws.labels, ws.cells, ws.tasks, ws.documents, ws.workspace, ws.canvas, ws.canvases, bodies, user?.id, fieldText, size, held])

  // Only so many rows are drawn (typing more narrows them).
  const [shownGroups, more] = useMemo(() => {
    let left = ROWS_MAX
    const out = groups.map((g) => {
      const rows = g.rows.slice(0, Math.max(0, left))
      left -= rows.length
      return { ...g, rows }
    })
    const all = groups.reduce((s, g) => s + g.rows.length, 0)
    return [out.filter((g) => g.rows.length), all - Math.min(all, ROWS_MAX)]
  }, [groups])

  const go = useCallback(
    (row: Row) => {
      // On another canvas (D-302): that canvas first, then on from there (Finder, above).
      if (row.dest.canvas && row.dest.canvas !== ws.canvas) {
        waiting = row
        waitingSince = performance.now()
        closeFinder()
        return navigate(canvasPath(ws.wid, row.dest.canvas))
      }
      goRow(row, ws)
    },
    [ws, navigate],
  )
  const where = useCallback((d: Dest) => whereOf(d, ws.documents, ws.canvases), [ws.documents, ws.canvases])

  return (
    <>
      <PartView of={findWindow}>
        {({ FindModal }) => (
      <FindModal
        groups={shownGroups}
        going={going}
        searching={searching}
        more={more}
        found={found instanceof RegExp ? found : null}
        bad={re === 'bad'}
        query={query}
        opts={opts}
        here={here}
        scopes={scopes}
        scope={scope}
        onScope={setScope}
        field={field}
        go={go}
        whereOf={where}
      />
        )}
      </PartView>
      {looking && <FindBodies />}
    </>
  )
}

// Going to a match on the canvas shown.
function goRow(row: Row, ws: WorkspaceCtx) {
  const d = row.dest
  if (d.kind === 'alone') {
    closeFinder()
    return useDocUi.setState({ reading: d.doc.id, editing: false, beside: false })
  }
  if (d.kind === 'place') return findGo({ ...(d.target ?? { kind: 'space', space: d.place.space, k: 0 }), place: d.place })
  // A kanban's task (D-261): its kanban's focus, the task picked.
  if (d.kind === 'lens' && kindOfPiece(d.piece) === 'kanban' && d.target.key?.startsWith('task:')) return goToTask(d.piece, ws.tasks, { id: d.target.key.slice(5) }, ws.pieces)
  if (d.kind === 'lens') {
    const page = d.page
    if (page !== undefined) {
      const set = { [d.piece.id]: page }
      if (kindOfPiece(d.piece) === 'documents') useDocUi.setState((s) => ({ pages: { ...s.pages, ...set } }))
      else useTableUi.setState((s) => ({ pages: { ...s.pages, ...set } }))
    }
    return findGo({ ...d.target, focus: d.piece.id })
  }
  if (d.kind === 'doc') return findGo({ ...d.target, focus: d.piece.id })
  useDocUi.setState({ readers: [d.doc.id], listHidden: false })
  findGo({ ...d.target, focus: d.list.id })
}

// How long typing pauses before it's looked for; rows drawn at most.
const SETTLE_MS = 160
const ROWS_MAX = 150
// A place to go to (D-482: drawn, not a font's `⌖`).
const TARGET = <TargetIcon />

// Where a match is, in words: under the preview's title.
function whereOf(dest: Dest, documents: WithId<Doc>[], canvases: { id: string; name?: string }[]) {
  if (dest.kind === 'place') return dest.place.space === CANVAS ? (dest.canvas ? `on ${canvases.find((c) => c.id === dest.canvas)?.name ?? 'another canvas'}` : 'on the canvas') : 'in its plane'
  if (dest.kind === 'alone') return `${dest.doc.title} · in no list`
  if (dest.kind === 'reader') return `${dest.doc.title} · beside ${dest.list.name || 'the documents'}`
  if (dest.kind === 'doc') return documents.find((d) => d.id === dest.piece.docId)?.title ?? 'document'
  return `${dest.piece.name || KIND_NAME[kindOfPiece(dest.piece)]} · ${KIND_NAME[kindOfPiece(dest.piece)]}`
}

// Every document's text you may read, loaded while something's typed (kept for the tab), so they're found too.
const BODIES_MOST = 60
function FindBodies() {
  const { documents } = useWs()
  return (
    <>
      {documents
        .filter((d) => d.kind === 'markdown' || d.kind === 'report')
        .slice(0, BODIES_MOST)
        .map((d) => (
          <BodyOf key={d.id} d={d} />
        ))}
    </>
  )
}

function BodyOf({ d }: { d: WithId<Doc> }) {
  const { wid } = useWs()
  const body = useDocBody(wid, d)
  useEffect(() => {
    if (body.data && useBodies.getState()[d.id] !== body.data) useBodies.setState({ [d.id]: body.data })
  }, [body.data, d.id])
  return null
}
