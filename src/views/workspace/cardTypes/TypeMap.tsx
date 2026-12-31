// How the types link (D-517, docs/specs/card-types.md §9 phase 5): a map of every type, the pack's and the workspace's
// own, a line for each link with its kind's word on it, solid when a card needs that link and dashed when it doesn't. It
// places itself (typeMapLayout.ts). Press a type and its lines stay bright; press a word and the link is changed under the
// map: its kind, whether every card needs one, what its section is called on the other type, taking it away. A link is
// drawn by dragging from a type of the workspace's own to another, or picked from `link it to` under the map, which is
// the keyboard's way and a finger's. The pack's types and links are read only, so is everything without `change`.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { aType, typeDef, type CardTypeDef, type TypeRelation } from '../../../model/cardTypes'
import { inText, type LinkSteps } from '../../../model/ownTypes'
import { LINK_KINDS, linkGroup, linkLabel } from '../../../model/edges'
import { OWN_LINKS_MAX, OWN_TYPE_NAME_MAX } from '../../../model/limits'
import { DRAG_PX } from '../../../ui/foundation/feel'
import { dragPointer } from '../../../ui/foundation/dragPointer'
import { Button } from '../../../ui/primitives/Button'
import { Checkbox } from '../../../ui/primitives/Checkbox'
import { CommitField } from '../../../ui/primitives/CommitField'
import { Select } from '../../../ui/patterns/Select'
import { Note, Row, Section } from '../../../ui/patterns/SettingsForm'
import { typeMapLayout } from './typeMapLayout'
import styles from './TypeMap.module.css'
import { isSixId } from '../../../model/packs/founder'
import { bundleOf } from '../../../model/packs'
import { bundleName } from '../../../model/uses'

type Props = {
  // Every type, in the flow's order.
  types: readonly CardTypeDef[]
  // Changes one of the workspace's own types' links; left out, the map is only read.
  change?: (type: string, links: LinkSteps) => void
}
// What's picked: a type, or the link from one type to another (there is one at most).
type Picked = { type: string } | { from: string; to: string } | null
type Px = { x: number; y: number }

// Past this many links the map says only the words of the type picked: all of them would cover it.
const WORDS_MAX = 24

const KINDS = LINK_KINDS.map((k) => ({ value: k.kind as string, label: k.label }))
const tone = (kind: string) => `var(--link-${linkGroup(kind)})`
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

// From the edge of `b`'s box back along the line from `a`: where its arrow ends, so the block doesn't cover it.
function edge(a: Px, b: Px, half: { w: number; h: number }): Px {
  const dx = a.x - b.x
  const dy = a.y - b.y
  const t = Math.min(dx ? half.w / Math.abs(dx) : 1, dy ? half.h / Math.abs(dy) : 1, 1)
  return { x: b.x + dx * t, y: b.y + dy * t }
}

export function TypeMap({ types, change }: Props) {
  const [picked, setPicked] = useState<Picked>(null)
  // A link being drawn: from a type to the pointer, over another type or none.
  const [drawing, setDrawing] = useState<{ from: string; x: number; y: number; over: string | null } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  // A drag just ended: the click its release makes on the type it began on isn't a press of it.
  const dragged = useRef(false)
  const blocks = useRef(new Map<string, HTMLElement>())
  const arrow = useId()
  // The map's own size and each block's half, to end a line at a block's edge.
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = box.current!
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const seen = new ResizeObserver(measure)
    seen.observe(el)
    return () => seen.disconnect()
  }, [])

  const links = useMemo(() => {
    const here = new Set<string>(types.map((t) => t.id))
    return types.flatMap((t) => t.relations.filter((r) => here.has(r.to)))
  }, [types])
  // Placed again only when a type or a link comes or goes, not when one is renamed or its words change.
  const shape = JSON.stringify([types.map((t) => t.id), links.map((l) => [l.from, l.to])])
  const map = useMemo(() => {
    const [ids, ends] = JSON.parse(shape) as [string[], [string, string][]]
    return typeMapLayout(ids, ends.map(([from, to]) => ({ from, to })))
  }, [shape])
  const px = (id: string): Px => ({ x: map.at.get(id)!.x * size.w, y: map.at.get(id)!.y * size.h })
  const half = (id: string) => ({ w: (blocks.current.get(id)?.offsetWidth ?? 0) / 2, h: (blocks.current.get(id)?.offsetHeight ?? 0) / 2 })

  const link = picked && 'from' in picked ? links.find((l) => l.from === picked.from && l.to === picked.to) : undefined
  // The type picked; a link picked that isn't there (not written yet, refused, taken away) is its type's.
  const typeId = picked && ('type' in picked ? picked.type : link ? undefined : picked.from)
  const type = types.find((t) => t.id === typeId)
  // The keyboard follows: to a link's word once it is there, to its type's block when it goes with what held the focus.
  const now = link ? `${link.from}>${link.to}` : null
  const last = useRef<string | null>(null)
  useEffect(() => {
    const was = last.current
    last.current = now
    const lost = !document.activeElement || document.activeElement === document.body
    if (now && now !== was && lost) box.current?.querySelector<HTMLElement>(`[data-link="${CSS.escape(now)}"]`)?.focus()
    else if (!now && was && lost) blocks.current.get(was.split('>')[0])?.focus()
  }, [now])
  // With something picked the lines that aren't about it step back.
  const about = (l: TypeRelation) => (link ? l === link : !type || l.from === type.id || l.to === type.id)
  const crowded = links.length > WORDS_MAX
  const own = (id: string) => !!change && !isSixId(id)
  const full = (t: CardTypeDef) => t.relations.length >= OWN_LINKS_MAX
  // Two types have one link from one to the other: drawn again, the one there is picked.
  const join = (from: string, to: string) => {
    const t = types.find((x) => x.id === from)!
    if (!links.some((l) => l.from === from && l.to === to)) {
      if (full(t)) return setPicked({ type: from })
      change!(from, { set: [{ to, kind: 'relates' }] })
    }
    setPicked({ from, to })
  }

  // A press on a type picks it; a drag from one of the workspace's own draws a link to the type it ends on.
  const press = (e: PointerEvent<HTMLElement>, from: string) => {
    if (e.button !== 0 || !own(from)) return
    const r = box.current!.getBoundingClientRect()
    const start = { x: e.clientX, y: e.clientY }
    let over: string | null = null
    let drawn = false
    dragged.current = false
    dragPointer(
      e,
      (ev) => {
        if (!drawn && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < DRAG_PX) return
        drawn = dragged.current = true
        over =
          types.find((t) => {
            const b = blocks.current.get(t.id)!.getBoundingClientRect()
            return t.id !== from && ev.clientX >= b.left && ev.clientX <= b.right && ev.clientY >= b.top && ev.clientY <= b.bottom
          })?.id ?? null
        setDrawing({ from, x: ev.clientX - r.left + box.current!.scrollLeft, y: ev.clientY - r.top, over })
      },
      (ev) => {
        setDrawing(null)
        if (drawn && over && ev.type !== 'pointercancel') join(from, over)
      },
    )
  }

  const free = type && own(type.id) ? types.filter((t) => t.id !== type.id && !type.relations.some((r) => r.to === t.id)) : []
  const lineTo = drawing?.over ? edge(px(drawing.from), px(drawing.over), half(drawing.over)) : drawing
  const mine = types.some((t) => own(t.id))
  return (
    <Section label="how they link">
      <div className={styles.scroll}>
        <div ref={box} className={styles.map} style={{ ['--cols' as string]: map.cols, ['--rows' as string]: map.rows }} data-type-map>
          <svg /* kit-ok: a picture, not an icon: the map's lines */ className={styles.lines} aria-hidden>
            <defs>
              <marker id={arrow} viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto">
                <path d="M0 0 8 4 0 8z" fill="context-stroke" />
              </marker>
            </defs>
            {size.w > 0 &&
              links.map((l) => {
                const a = px(l.from)
                const b = edge(a, px(l.to), half(l.to))
                return <line key={`${l.from}>${l.to}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={tone(l.kind)} data-needed={l.expected || undefined} data-back={!about(l) || undefined} markerEnd={`url(#${arrow})`} />
              })}
            {drawing && lineTo && <line x1={px(drawing.from).x} y1={px(drawing.from).y} x2={lineTo.x} y2={lineTo.y} className={styles.drawing} markerEnd={`url(#${arrow})`} />}
          </svg>
          {types.map((t) => (
            <button /* kit-ok: a type's block on the map, pressed to pick it and dragged from to link it */
              key={t.id}
              ref={(el) => void (el ? blocks.current.set(t.id, el) : blocks.current.delete(t.id))}
              type="button"
              className={styles.type}
              style={{ left: `${map.at.get(t.id)!.x * 100}%`, top: `${map.at.get(t.id)!.y * 100}%`, ['--tone' as string]: t.tone }}
              aria-pressed={type?.id === t.id}
              data-type={t.id}
              data-own={own(t.id) || undefined}
              data-over={drawing?.over === t.id || undefined}
              title={t.name}
              onPointerDown={(e) => press(e, t.id)}
              onClick={() => (dragged.current ? (dragged.current = false) : setPicked({ type: t.id }))}
            >
              {t.name}
            </button>
          ))}
          {links.map((l, i) => (crowded && (!picked || !about(l)) ? null : (
            <button /* kit-ok: a link's word on its line, in the link's colour */
              key={`${l.from}>${l.to}`}
              type="button"
              className={styles.word}
              style={{ left: `${map.words[i].x * 100}%`, top: `${map.words[i].y * 100}%`, ['--tone' as string]: tone(l.kind) } as CSSProperties}
              aria-label={`${capital(aType(l.from))} ${linkLabel(l.kind)} ${aType(l.to)}`}
              aria-pressed={l === link}
              data-link={`${l.from}>${l.to}`}
              data-back={!about(l) || undefined}
              onClick={() => setPicked({ from: l.from, to: l.to })}
            >
              {linkLabel(l.kind)}
            </button>
          )))}
        </div>
      </div>
      {link ? (
        own(link.from) ? (
          <LinkForm key={`${link.from}>${link.to}`} link={link} change={(steps) => change!(link.from, steps)} done={() => setPicked({ type: link.from })} />
        ) : (
          <Row label={`${capital(aType(link.from))} ${linkLabel(link.kind)} ${aType(link.to)}`} hint={link.expected ? `Every ${inText(typeDef(link.from).name)} needs one.` : undefined}>
            {isSixId(link.from) && <span className={styles.said}>{`${bundleName(bundleOf(typeDef(link.from)))}’s, it stays`}</span>}
          </Row>
        )
      ) : type ? (
        <Row label={type.name} hint={type.meaning || undefined}>
          {!own(type.id) ? (
            isSixId(type.id) && change && <span className={styles.said}>{`${bundleName(bundleOf(type))}’s; a type of your own can link to it`}</span>
          ) : full(type) ? (
            <span className={styles.said}>{`has ${OWN_LINKS_MAX} links, the most a type can have`}</span>
          ) : free.length ? (
            <Select<string> ariaLabel={`Link ${type.name} to`} value="" options={[{ value: '', label: 'link it to…' }, ...free.map((t) => ({ value: t.id as string, label: t.name }))]} onChange={(to) => to && join(type.id, to)} />
          ) : (
            <span className={styles.said}>linked to every type</span>
          )}
        </Row>
      ) : (
        <Note>{mine ? 'Drag from a type of your own to another to link them. Press a word to change that link.' + (crowded ? ' With this many links, press a type to see its words.' : '') : change ? 'Make a type of your own to link it to these.' : 'Press a type to see what it links to.'}</Note>
      )}
    </Section>
  )
}

// The link picked, changed in place; links already drawn on planes stay as they are.
function LinkForm({ link, change, done }: { link: TypeRelation; change: (steps: LinkSteps) => void; done: () => void }) {
  const from = typeDef(link.from)
  const set = (s: { kind?: string; there?: string | null; must?: boolean }) => change({ set: [{ to: link.to, ...s }] })
  const fallback = from.plural
  return (
    <>
      <Row label={`${capital(aType(link.from))} … ${aType(link.to)}`} hint="The kind a link between them gets. Links already drawn keep theirs.">
        <Select<string> ariaLabel={`How ${aType(link.from)} links to ${aType(link.to)}`} value={link.kind} options={KINDS} onChange={(kind) => set({ kind })} />
      </Row>
      <Row label={`every ${inText(from.name)} needs one`} hint="One without it says so in its panel.">
        <Checkbox aria-label={`Every ${inText(from.name)} needs ${aType(link.to)}`} checked={!!link.expected} onChange={(must) => set({ must })} />
      </Row>
      <Row wide label={`on ${aType(link.to)}`} hint="What its section is called there.">
        <CommitField line label={`The section's name on ${aType(link.to)}`} placeholder={fallback} maxLength={OWN_TYPE_NAME_MAX} value={link.there === fallback ? '' : link.there} onSave={(v) => set({ there: v.trim() || null })} />
      </Row>
      <Row label="take it away" hint="Cards stay linked; their types no longer say so.">
        <Button
          size="sm"
          tone="danger"
          onClick={() => {
            change({ drop: [link.to] })
            done()
          }}
        >
          delete
        </Button>
      </Row>
    </>
  )
}
