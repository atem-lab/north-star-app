// The finder's window (D-495, replacing D-236's prompt look): one size from its first frame. A slim paper head holds
// the field and its switches; under it, on the dark, what to look through (`all`, then each kind that has something,
// with its count) and, with several canvases, where. The list on the left is grouped by where things live (a piece
// with its number and colour, Talk, the notes), each row a tile in its colour, what it is with the hit lit, and a line
// saying what kind of thing it is. The preview fills the right side, close on the match; what it is and where are
// written over its top, closer/further and the one that goes over its foot. A conversation's preview is its messages
// (fetched only for the one picked), a note's plays its demo. Nothing typed: where you went lately, the places here,
// the pages beside the canvas. ↑ ↓ pick, Enter goes, Tab steps what to look through, alt C W X the switches.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { CANVAS } from '../../../data/labels'
import { useMessages, useReads } from '../../../data/threads'
import { myUid } from '../threads/Threads'
import { isNew } from '../../../model/talk'
import { doneCols, isFinished } from '../../../model/tasks'
import { ago } from '../../../ui/foundation/ago'
import { KIND_NAME, kindOfPiece } from '../../../data/pieces'
import { useWs } from '../canvas/context'
import { BundlesIcon, DeckIcon, DocumentsIcon, FindIcon, GuideIcon, MinusIcon, OpenIcon, PlusIcon, TalkIcon } from '../../../ui/icons/icons'
import { KIND_ICON } from '../../../ui/icons/kinds'
import { closeFinder, matchesIn, setQuery, toggleOpt, type FindOpts, type FindScope } from './find'
import type { Dest, Group, Row } from './findIndex'
import { FindPreview } from './FindPreview'
import { CATS, latelyFound, rememberFound, useNotesFound, useTalkFound, type Cat, type FoundRow } from './elsewhere'
import { CARD_TONE } from '../../../ui/foundation/cardTone'
import { PIECE_TONE } from '../../../ui/foundation/pieceTone'
import { Window } from '../../../ui/patterns/Window'
import { stopCanvas } from '../../../ui/foundation/canvasGuard'
import { Button } from '../../../ui/primitives/Button'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { Empty } from '../../../ui/primitives/Empty'
import { Label } from '../../../ui/primitives/Label'
import { Paper } from '../../../ui/primitives/Paper'
import { Hit } from '../../../ui/primitives/PromptRow'
import { PromptField } from '../../../ui/primitives/PromptField'
import { Tabs } from '../../../ui/primitives/Tabs'
import { Demo } from '../../../onboarding/Demo'
import { openPlace, PLACE_NAME, type Place } from '../places/placeStore'
import styles from './FindModal.module.css'

type Props = {
  groups: Group[]
  going: boolean
  searching: boolean
  // Rows past the most drawn (typing more narrows them).
  more: number
  found: RegExp | null
  bad: boolean
  query: string
  opts: FindOpts
  here: string
  scopes: FindScope[]
  scope: FindScope
  onScope: (s: FindScope) => void
  field: RefObject<HTMLInputElement | HTMLTextAreaElement | null>
  go: (row: Row) => void
  whereOf: (dest: Dest) => string
}

// Its size, the list's width, how far from the window's edges at least.
const SIZE = { w: 1180, h: 720, list: 420, edge: 16 }
const SWITCHES: { k: keyof FindOpts; label: string; title: string; code: string }[] = [
  { k: 'caseSensitive', label: 'case', title: 'match case', code: 'KeyC' },
  { k: 'words', label: 'words', title: 'whole words', code: 'KeyW' },
  { k: 'regex', label: 'regex', title: 'regular expression', code: 'KeyX' },
]
const SCOPE_NAME: Record<FindScope, string> = { here: 'here', canvas: 'this canvas', everywhere: 'everywhere' }
// How long a pick rests before the preview draws it; how close the preview starts on a match inside a piece.
const PREVIEW_MS = 80
const ZOOM = { min: 1, max: 6, step: 1.5, inside: 1.8 }
const TALK_TINT = 'var(--accent-magenta)'
const NOTE_TINT = 'var(--accent-cyan)'

type Section = { key: string; name: ReactNode; glyph?: ReactNode; tone?: string; rows: FoundRow[] }

export function FindModal({ groups, going, searching, more, found, bad, query, opts, here, scopes, scope, onScope, field, go, whereOf }: Props) {
  const ws = useWs()
  const listEl = useRef<HTMLDivElement>(null)
  const [cat, setCat] = useState<Cat | 'all'>('all')
  const typed = !!query && !going

  // The canvas's rows (and tasks', documents'), each with its kind, colour and the piece it lives in.
  const rows: FoundRow[] = useMemo(
    () =>
      groups.flatMap((g) =>
        g.rows.map((r): FoundRow => {
          const d = r.dest
          const place = g.space === 'places'
          const c: Cat = place && going ? 'go' : d.kind === 'lens' && d.target.key?.startsWith('task:') ? 'tasks' : d.kind === 'reader' || d.kind === 'alone' || d.kind === 'doc' ? 'docs' : 'canvas'
          const piece = ws.pieces.find((p) => p.id === pieceOf(d))
          const kindOf = piece ? kindOfPiece(piece) : null
          const card = r.tone ? CARD_TONE[r.tone as keyof typeof CARD_TONE] : undefined
          const kind = r.id.startsWith('card:') ? r.hint || 'card' : c === 'tasks' ? 'task' : c === 'docs' ? 'document' : place ? (kindOf ? KIND_NAME[kindOf] : 'place') : r.hint || 'match'
          return {
            id: r.id,
            cat: c,
            text: r.text,
            kind,
            tint: card ?? (kindOf ? PIECE_TONE[kindOf] : 'var(--fg-dim)'),
            line: c === 'tasks' ? r.hint || undefined : undefined,
            glyph: r.glyph === '·' && kindOf ? KIND_ICON[kindOf] : r.glyph,
            where: place ? whereOf(d) : g.title,
            piece: piece?.id ?? null,
            go: () => go(r),
            row: r,
          }
        }),
      ),
    [groups, going, go, whereOf, ws.pieces],
  )
  const talk = useTalkFound(found)
  const notes = useNotesFound(found)
  const pages = useMemo(
    () =>
      (['talk', 'tasks', 'docs', 'bundles'] as Place[]).map(
        (p): FoundRow => ({ id: `page:${p}`, cat: 'go', text: PLACE_NAME[p], icon: p === 'talk' ? <TalkIcon /> : p === 'tasks' ? <DeckIcon /> : p === 'bundles' ? <BundlesIcon /> : <DocumentsIcon />, kind: 'page', tint: 'var(--fg-dim)', line: 'beside the canvas', where: 'beside the canvas', piece: null, go: () => (closeFinder(), openPlace(p)) }),
      ),
    [],
  )
  const all = useMemo(() => (typed ? [...rows, ...talk, ...notes] : []), [typed, rows, talk, notes])
  const count = (c: Cat) => all.filter((r) => r.cat === c).length
  const kinds = CATS.filter((c) => count(c.k) > 0)
  const shownCat = cat === 'all' || kinds.some((k) => k.k === cat) ? cat : 'all'
  const shown = useMemo(() => (shownCat === 'all' ? all : all.filter((r) => r.cat === shownCat)), [all, shownCat])

  // Typed: by where things live (a piece, Talk, the notes). Nothing typed: lately, the places here, the pages.
  const sections: Section[] = useMemo(() => {
    if (!typed)
      return [
        { key: 'lately', name: 'lately', rows: latelyFound() },
        { key: 'here', name: here === CANVAS ? 'on the canvas' : 'in the plane', rows: rows.filter((r) => r.cat === 'go') },
        { key: 'pages', name: 'beside the canvas', rows: pages },
      ].filter((s) => s.rows.length)
    const out: Section[] = []
    for (const r of shown) {
      const key = r.cat === 'talk' ? 'talk' : r.cat === 'notes' ? 'notes' : (r.piece ?? r.where)
      let s = out.find((x) => x.key === key)
      if (!s) {
        const piece = ws.pieces.find((p) => p.id === r.piece)
        const kindOf = piece ? kindOfPiece(piece) : null
        s =
          r.cat === 'talk'
            ? { key, name: 'Talk', glyph: <TalkIcon />, tone: TALK_TINT, rows: [] }
            : r.cat === 'notes'
              ? { key, name: 'Notes', glyph: <GuideIcon />, tone: NOTE_TINT, rows: [] }
              : { key, name: piece ? <PieceName name={piece.name ?? ''} /> : r.where, glyph: kindOf ? KIND_ICON[kindOf] : undefined, tone: kindOf ? PIECE_TONE[kindOf] : undefined, rows: [] }
        out.push(s)
      }
      s.rows.push(r)
    }
    return out
  }, [typed, rows, pages, here, shown, ws.pieces])
  const flat = useMemo(() => sections.flatMap((s) => s.rows), [sections])

  const [at, setAt] = useState(0)
  useEffect(() => setAt(0), [query, shownCat, opts, scope])
  const picked = flat[Math.min(at, flat.length - 1)] ?? null
  // The preview follows the pick once it rests (arrows held run through without drawing each one).
  const [previewed, setPreviewed] = useState<FoundRow | null>(picked)
  useEffect(() => {
    const t = setTimeout(() => setPreviewed(picked), previewed ? PREVIEW_MS : 0)
    return () => clearTimeout(t)
    // When the pick changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked?.id, picked?.row])
  useEffect(() => {
    listEl.current?.querySelector('[data-picked]')?.scrollIntoView({ block: 'nearest' })
  }, [picked?.id])

  const goRow = (r: FoundRow) => (rememberFound(r), r.go())
  const keys = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    // The field passes its keys on (⌘F again reaches the window): Escape stays here.
    if (e.key === 'Escape') return (e.preventDefault(), e.stopPropagation(), closeFinder())
    if (e.key === 'Tab') {
      e.preventDefault()
      const order: (Cat | 'all')[] = ['all', ...kinds.map((k) => k.k)]
      const i = order.indexOf(shownCat)
      return setCat(order[(i + (e.shiftKey ? -1 : 1) + order.length) % order.length])
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const n = flat.length
      if (n) setAt((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + n) % n)
      return
    }
    if (e.key === 'Enter') return (e.preventDefault(), picked && goRow(picked))
    const sw = e.altKey && SWITCHES.find((s) => s.code === e.code)
    if (sw) return (e.preventDefault(), toggleOpt(sw.k))
  }

  const w = Math.min(SIZE.w, window.innerWidth - 2 * SIZE.edge)
  const h = Math.min(SIZE.h, window.innerHeight - 2 * SIZE.edge)
  const name = ws.workspace.name || 'this workspace'
  const refocus = () => field.current?.focus()
  let i = -1
  return (
    // The one Window (D-359), bare, coming cell by cell as every window does (Appear): in the middle over its scrim,
    // the field focused as it opens and the focus back after; its keys (Escape, Tab, the arrows) are the finder's own, so the Window neither hears Escape nor keeps Tab.
    // Drawn where the workspace's layout is (no portal); no press goes through it to the canvas.
    <Window
      label="Find"
      onClose={closeFinder}
      escape={false}
      trap={false}
      look="bare"
      entrance="cells"
      focus={field as RefObject<HTMLElement | null>}
      scrimProps={{ className: styles.scrim, ...stopCanvas }}
      className={styles.modal}
      style={{ width: w, height: h }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <Paper as="header" className={styles.head}>
        <PromptField
          ref={field}
          sign={<FindIcon />}
          className={styles.field}
          value={query}
          onChange={setQuery}
          onSubmit={() => {}}
          onKeyDown={keys}
          passKeys
          invalid={bad}
          label="Find"
          placeholder={`Find in ${name}: a card, a task, a message, a note`}
          controls="find-list"
          active={picked ? `find-${picked.id}` : undefined}
        />
        <ButtonGroup className={styles.switches} label="How to match">
          {SWITCHES.map((s) => (
            <Button key={s.k} pressed={opts[s.k]} title={s.title} onClick={() => (toggleOpt(s.k), refocus())}>
              {s.label}
            </Button>
          ))}
        </ButtonGroup>
      </Paper>
      {(typed || scopes.length > 1) && (
        <div className={styles.kinds}>
          {typed && (
            <Tabs
              look="segments"
              label="What to look through"
              className={styles.kindTabs}
              options={[{ value: 'all', label: 'all', count: all.length }, ...kinds.map((k) => ({ value: k.k, label: k.name, count: count(k.k) }))]}
              value={shownCat}
              onChange={(v) => (setCat(v as Cat | 'all'), refocus())}
              keyboard={false}
            />
          )}
          {scopes.length > 1 && (
            <Tabs look="segments" label="Where" className={styles.scope} options={scopes.map((s) => ({ value: s, label: SCOPE_NAME[s] }))} value={scope} onChange={(s) => (onScope(s), refocus())} keyboard={false} />
          )}
        </div>
      )}
      <div className={styles.body} style={{ gridTemplateColumns: `${SIZE.list}px minmax(0, 1fr)` }}>
        <div ref={listEl} id="find-list" className={styles.list} role="listbox" aria-label="Found" data-scrolls>
          {sections.map((s) => (
            <section key={s.key} role="group" aria-label={typeof s.name === 'string' ? s.name : undefined}>
              <h3 className={styles.sectionHead} style={s.tone ? ({ '--tone': s.tone } as CSSProperties) : undefined}>
                {s.glyph && <span className={styles.sectionGlyph}>{s.glyph}</span>}
                <Label face="control" className={styles.sectionName}>{s.name}</Label>
                {typed && <span className={styles.sectionCount}>{s.rows.length}</span>}
              </h3>
              {s.rows.map((r) => {
                i += 1
                const n = i
                const on = r.id === picked?.id
                return (
                  <div
                    key={r.id}
                    id={`find-${r.id}`}
                    role="option"
                    aria-selected={on}
                    data-picked={on || undefined}
                    className={styles.row}
                    style={{ '--tone': r.tint } as CSSProperties}
                    onPointerMove={() => !on && setAt(n)}
                    onClick={() => (going ? goRow(r) : (setAt(n), refocus()))}
                    onDoubleClick={() => goRow(r)}
                  >
                    <span className={styles.tile} aria-hidden>
                      {r.icon ?? r.glyph}
                    </span>
                    <span className={styles.rowText}>
                      <span className={styles.rowTitle}>{found ? <Hit text={r.text} ranges={matchesIn(r.text, found, 50)} tone="found" /> : r.text}</span>
                      <span className={styles.rowLine}>
                        <span className={styles.rowKind}>{r.kind.charAt(0).toUpperCase() + r.kind.slice(1)}</span>
                        {r.line && <span className={styles.rowDetail}>{found && typeof r.line === 'string' ? <Hit text={r.line} ranges={matchesIn(r.line, found, 20)} tone="found" /> : r.line}</span>}
                      </span>
                    </span>
                  </div>
                )
              })}
            </section>
          ))}
          {more > 0 && <Empty className={styles.more}>{`${more} more: type more to narrow`}</Empty>}
          {!flat.length && (
            <Empty className={styles.none}>{searching ? 'searching' : bad ? 'Not a regular expression.' : query ? `Nothing ${scope === 'here' ? 'here' : `in ${name}`} has “${query}”.` : 'Nothing to go to yet.'}</Empty>
          )}
        </div>
        <Preview row={previewed} found={found} onGo={goRow} />
      </div>
    </Window>
  )
}

// The piece a match lives in, if any.
export function pieceOf(d: Dest): string | null {
  if (d.kind === 'place') return d.place.space === CANVAS ? d.place.id : d.place.space
  if (d.kind === 'reader') return d.list.id
  if (d.kind === 'alone') return null
  return d.piece.id
}

// A piece's name as the canvas writes it: its leading number magenta.
function PieceName({ name }: { name: string }) {
  const m = /^(\d+)\s+(.*)$/.exec(name)
  if (!m) return <>{name}</>
  return (
    <>
      <span className={styles.num}>{m[1]}</span> {m[2]}
    </>
  )
}

// ── The preview: the whole right side, close on the match, its words over it ─────────────────────────────────────
function Preview({ row, found, onGo }: { row: FoundRow | null; found: RegExp | null; onGo: (r: FoundRow) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // Each match keeps its own zoom while the finder's open.
  const [zooms, setZooms] = useState<Record<string, number>>({})
  const key = row?.id ?? ''
  const zoom = zooms[key] ?? (row?.row && row.cat !== 'go' ? ZOOM.inside : ZOOM.min)
  const setZoom = (z: number) => setZooms((all) => ({ ...all, [key]: Math.round(Math.min(ZOOM.max, Math.max(ZOOM.min, z)) * 100) / 100 }))
  return (
    <div ref={box} className={styles.preview}>
      {row && size.w > 0 && (
        <>
          <div className={styles.stage}>
            {row.row ? (
              <FindPreview dest={row.row.dest} re={found} w={size.w} h={size.h} zoom={zoom} onZoom={setZoom} cover />
            ) : row.thread ? (
              <TalkPreview tid={row.thread} found={found} />
            ) : row.note?.scene ? (
              <div className={styles.demo}>
                <Demo scene={row.note.scene} width={Math.min(size.w - 96, 720)} bare />
              </div>
            ) : (
              <PageInside place={row.id.slice('page:'.length) as Place} />
            )}
          </div>
          <div className={styles.over} style={{ '--tone': row.tint } as CSSProperties}>
            <Label face="control" className={styles.overKind}>{row.thread ? `talk · ${row.kind}` : row.note ? `${row.note.area} · ${row.kind}` : `${row.where} · ${row.kind}`}</Label>
            <h2 className={styles.overTitle}>{found ? <Hit text={row.text} ranges={matchesIn(row.text, found, 20)} tone="found" /> : row.text}</h2>
            {row.note && <p className={styles.overBody}>{row.note.body.replace(/`/g, '')}</p>}
          </div>
          <div className={styles.foot}>
            {row.row && (
              <ButtonGroup className={styles.zoom} label="Preview zoom">
                <Button icon disabled={zoom <= ZOOM.min} aria-label="Further" title="further" onClick={() => setZoom(zoom / ZOOM.step)}>
                  <MinusIcon />
                </Button>
                <Button icon disabled={zoom >= ZOOM.max} aria-label="Closer" title="closer" onClick={() => setZoom(zoom * ZOOM.step)}>
                  <PlusIcon />
                </Button>
              </ButtonGroup>
            )}
            <Button tone="primary" onClick={() => onGo(row)}>
              {row.note ? (row.note.seen ? 'watch again' : 'watch') : row.thread ? 'open in talk' : row.cat === 'go' && !row.row ? 'open' : 'go there'}
              {!row.note && <OpenIcon />}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

// A page beside the canvas, nothing typed: what's newest in it, as its own rows (Talk's last conversations, the tasks
// due soonest, the documents last changed), so its preview shows what's in it as every other preview does.
const INSIDE_MOST = 5
function PageInside({ place }: { place: Place }) {
  const ws = useWs()
  const me = myUid()
  const seen = useReads(ws.wid, me || null).data?.seen
  const nameOf = (id: string) => ws.cards.find((c) => c.id === id)?.title ?? ws.pieces.find((p) => p.id === id)?.name ?? ws.tasks.find((t) => t.id === id)?.title ?? ws.documents.find((d) => d.id === id)?.title ?? 'something'
  type Line = { id: string; name: string; line?: string; when: string; fresh?: boolean }
  let lines: Line[]
  let count: string
  if (place === 'talk') {
    const open = ws.threads.filter((t) => !t.resolved).sort((a, b) => b.lastAt - a.lastAt)
    count = `${open.length} ${open.length === 1 ? 'conversation' : 'conversations'}`
    lines = open.slice(0, INSIDE_MOST).map((t) => ({ id: t.id, name: t.on === 'channel' ? `#${t.targetId}` : `on ${nameOf(t.targetId)}`, line: t.lastText ? `${t.lastName ?? ''}: ${t.lastText}` : undefined, when: ago(t.lastAt), fresh: isNew(t, seen, t.id, me) }))
  } else if (place === 'tasks') {
    const done = doneCols(ws.pieces)
    const open = ws.tasks.filter((t) => !isFinished(t, done)).sort((a, b) => (a.due ?? '~').localeCompare(b.due ?? '~') || b.createdAt - a.createdAt)
    count = `${open.length} open ${open.length === 1 ? 'task' : 'tasks'}`
    lines = open.slice(0, INSIDE_MOST).map((t) => ({ id: t.id, name: t.title || 'untitled', line: t.assigneeName, when: t.due ? `due ${t.due.slice(5)}` : ago(t.createdAt) }))
  } else {
    const docs = [...ws.documents].sort((a, b) => b.updatedAt - a.updatedAt)
    count = `${docs.length} ${docs.length === 1 ? 'document' : 'documents'}`
    lines = docs.slice(0, INSIDE_MOST).map((d) => ({ id: d.id, name: d.title || 'untitled', line: d.excerpt, when: ago(d.updatedAt) }))
  }
  return (
    <div className={styles.inside}>
      <Label face="control" className={styles.insideCount}>{lines.length ? count : `nothing in ${PLACE_NAME[place]} yet`}</Label>
      {lines.map((l) => (
        <div key={l.id} className={styles.insideRow}>
          <span className={styles.rowText}>
            <span className={styles.rowTitle}>
              {l.name}
              {l.fresh && <span className={styles.insideNew} aria-label="new" />}
            </span>
            {l.line && <span className={styles.rowLine}>{l.line}</span>}
          </span>
          <span className={styles.insideWhen}>{l.when}</span>
        </div>
      ))}
    </div>
  )
}

// A conversation: its messages (only the picked one's are fetched), the ones with the hit brighter, the first in view.
function TalkPreview({ tid, found }: { tid: string; found: RegExp | null }) {
  const { wid } = useWs()
  const msgs = useMessages(wid, tid).data ?? []
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    box.current?.querySelector('[data-hit]')?.scrollIntoView({ block: 'center' })
  }, [msgs.length, found])
  return (
    <div ref={box} className={styles.talk}>
      {msgs.map((m, k) => {
        const hit = !!found && matchesIn(m.text, found, 1).length > 0
        const same = k > 0 && msgs[k - 1].name === m.name
        return (
          <div key={m.id} className={styles.msg} data-hit={hit || undefined} data-run={same || undefined}>
            {!same && <span className={styles.msgWho}>{m.name}</span>}
            <span>{found ? <Hit text={m.text} ranges={matchesIn(m.text, found, 20)} tone="found" /> : m.text}</span>
          </div>
        )
      })}
    </div>
  )
}
