// A plane's cards (D-187), drawn in the plane's own px through a view (where its (0, 0) is and its zoom). On the canvas
// they're a picture, fitted in the plane, and the pointer passes through to the canvas (D-186); in focus they're live:
// a click selects (the cards' corner marks, D-150), a drag moves (5 px first, snapped to the grid, alt = free, held where
// dropped until the data's back). Its title is typed in its panel (D-221), never on the card.
// As on the old board (D-150): a card added while you look builds up cell by cell; pressed, its corner marks close in
// on its corners in its colour; dragged, it goes 0.8 round the point held and follows the pointer, its marks on where
// it lands at full size, and grows into them when let go.
// Inside (D-152, D-205): the type and, right of it, a status, regions or priority with the evidence as cells; the title;
// the facts line; tags as chips. Smaller on screen (D-153): the title alone, bigger, in whole words; far out its lines
// as bars. Links (D-207): a hovered card shows a `›` just right of it; dragged onto another card it draws a link there,
// selected with its label ready to type. Inside (D-225): a competitor grows on hover to hold its features as small
// cards by category (a strip at its foot says how many while it's closed); a feature with parts folds them into itself
// (`[−] 3 parts`), their cards shrinking into its rows, and grows back out on `[+]`.
// The selected card's right panel (D-219, D-221) opens at the right of the plane's part of the screen.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { faceList, typeCan, typeDef } from '../../../model/cardTypes'
import { cardBoxOf, cardWidth } from '../../../model/cards'
import { CARD, copyCards, foldCard, foldPackage, moveCard, moveCards, resizeHolder, spotRef, type Card } from '../../../data/cards'
import { resizedBox } from '../../../model/resizeBox'
import { boundsOf } from '../../../model/layout'
import { HOLDER_PX } from '../../../model/world'
import { planeOf } from '../../../data/places'
import { clipboard, copyThese, deleteHere, heldAt, onPlane, pasteCopies, pasteSame, selectedIds, setSelection, startGroupDrag, startMove, toggleSelected, useLanding } from '../canvas/selection'
import { toggleGuides, toggleSnap, useGuides } from '../canvas/guides'
import { keep, useFilter } from '../canvas/planeFilter'
import { useSearchParams } from 'react-router-dom'
import { useHistory } from '../../../data/history'
import { labelRef, moveMany } from '../../../data/labels'
import { byCategory, foldedHeight, foldsOf, frameOf, holderOpen, openHeight, partRowBox, type Box, type FaceRow } from '../../../model/cardInside'
import { rowName } from '../../../model/ownTypes'
import type { Label } from '../../../data/labels'
import { labelBox, TextItems } from '../text/TextItems'
import { usePeersOn } from '../canvas/collab'
import { BoxSelect, carriedStyle, EVERY_HANDLE, Landing, Marks, useSettledZoom, type Handle } from '../../../ui/primitives/Marks'
import { ThreadChip, useThreadOn } from '../threads/Threads'
import { CardPanel } from '../panels/CardPanel'
import { GRID, snap } from '../../../data/grid'
import { useRevealed } from '../../../state/curtain'
import { isReducedMotion } from '../../../state/motion'
import { runCells } from '../../../ui/primitives/Appear'
import type { PlaneCam } from '../canvas/viewStore'
import { dropCard, holdCard, toPlane, useCanvasView } from '../canvas/viewStore'
import { openedCard } from '../canvas/openedMiddle'
import { useWs, useWsNow } from '../canvas/context'
import { useStill } from '../canvas/still'
import { factsOf, useTaskTally, type Facts } from './cardFacts'
import { createEdge, linkKindFor, type Edge } from '../../../data/edges'
import { linkGroup } from '../../../model/edges'
import { drawLinks, ghostOf, LinkChips, LinkLines } from './PlaneLinks'
import { learn } from '../../../onboarding/learn'
import styles from './PlaneCards.module.css'
import { CELLS_SHUT } from '../../../ui/foundation/cellReveal'
import { CARD_TONE } from '../../../ui/foundation/cardTone'
import { PackageBand, PlaneCard, type Detail } from '../cards/PlaneCard'
import { CountList } from './CountList'
import { keysTaken } from '../../../ui/foundation/focus'
import { boxDrag, pressDrag, type DragBox } from '../../../ui/foundation/dragPointer'
import { focusNow } from '../../../state/address'
import { useWhole } from '../../../state/whole'
import { NextIcon } from '../../../ui/icons/icons'
import { isSixId } from '../../../model/packs/founder'
export type { Detail }

// How a card is drawn by how big it is on screen (D-111, D-153): everything while its small text (8 px) is 4 px or more;
// the title alone (24 px) while that's 5 px or more; then bars. Going back up takes 10 % more, so a view resting on a
// line doesn't flip them.
const FULL_AT = 4 / 8
const COMPACT_AT = 5 / 24
const HYSTERESIS = 1.1
const RANK: Record<Detail, number> = { far: 0, compact: 1, full: 2 }
function detailAt(scale: number, was: Detail): Detail {
  const up = (at: number, d: Detail) => (RANK[was] < RANK[d] ? at * HYSTERESIS : at)
  if (scale >= up(FULL_AT, 'full')) return 'full'
  if (scale >= up(COMPACT_AT, 'compact')) return 'compact'
  return 'far'
}

// Type = the left edge and the label in its colour (D-055, D-057).
type Props = { cards: Card[]; labels: Label[]; view: PlaneCam; live: boolean; editor: boolean }

// A plane's contents: its sections under its cards, its text over them (D-188). Its view moves only the world's
// transform: what's in it is drawn again when the zoom changes, never as the view pans.
// A folded parts tree was drawn in focus (the onboarding's `parts-folded`, D-315): said once a page load.
const partsSaid = { on: false }

export function PlaneCards({ cards, labels, view, live, editor }: Props) {
  const { wid } = useWs()
  // On the canvas the plane's picture is scaled again by the canvas's zoom.
  // Read as the level itself, so a wheel zoom re-renders the cards only when the level changes.
  const was = useRef<Detail>('full')
  // Drawn still in the finder's preview (D-236), its detail is read as in focus.
  const still = useStill()
  const settled = useSettledZoom(view.zoom, live)
  const detail = useCanvasView((s) => detailAt(view.zoom * (live || still ? 1 : (s.cams[wid]?.zoom ?? 1)), was.current))
  was.current = detail
  const [box, setBox] = useState<DragBox | null>(null)
  // Alt+drag on the plane draws a box: the cards and text it touches are selected (with shift, added).
  const boxSelect = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!live || !e.altKey || e.button !== 0) return
    e.stopPropagation()
    const r = e.currentTarget.getBoundingClientRect()
    const at = (ev: { clientX: number; clientY: number }) => toPlane(view, ev.clientX - r.left, ev.clientY - r.top)
    const keep = e.shiftKey ? selectedIds() : []
    boxDrag(e, at, setBox, (box) => setSelection([...new Set([...keep, ...onPlane.hit(box)])]))
  }
  // A card's panel open: it and what it's tied to stay lit, the rest dims (D-516).
  const opened = useCanvasView((s) => live && !!openedCard(s) && cards.some((c) => c.id === s.cardSelected))
  return (
    <div className={styles.layer} data-live={live || undefined} data-opened={opened || undefined} onPointerDown={boxSelect}>
      <div className={styles.world} data-world data-zooming={view.zoom !== settled || undefined} style={{ transform: `translate(${view.ox}px, ${view.oy}px) scale(${view.zoom})` }}>
        <Inside cards={cards} labels={labels} zoom={settled} detail={detail} live={live} editor={editor} still={still} box={box} />
      </div>
      {live && <Panel cards={cards} labels={labels} editor={editor} />}
    </div>
  )
}

type InsideProps = { cards: Card[]; labels: Label[]; zoom: number; detail: Detail; live: boolean; editor: boolean; still: boolean; box: { x0: number; y0: number; x1: number; y1: number } | null }

const Inside = memo(PlaneInside)
const Panel = memo(CardPanel)

function PlaneInside({ cards, labels, zoom, detail, live, editor, still, box }: InsideProps) {
  const ws = useWs()
  const { wid, evidence, competitorFeatures, listRows, edges, places, cardTypes } = ws
  // What every card's face is read through besides itself (D-536): the workspace's types (a count added, a stage
  // ticked) and its currency. A change to either draws every card again and works their facts out anew.
  const currency = ws.workspace?.currency
  const look = useMemo(() => `${currency ?? ''}|${(cardTypes ?? []).map((t) => `${t.id}:${t.updatedAt ?? t.createdAt ?? 0}`).join(',')}`, [currency, cardTypes])
  // Every card of the workspace, read (and listened to, D-287) only while a type here counts what is linked to its cards
  // or works out its progress from what is inside it (D-536): a request on another plane counts too.
  const all = cards.some((c) => {
    const t = typeDef(c.type)
    return t.counts?.length || (!isSixId(t.id) && (t.abilities.holds || t.abilities.parts))
  })
    ? ws.cards
    : undefined
  const tally = useTaskTally()
  // How many planes each card is on (D-281): its home and its places.
  const spread = useMemo(() => {
    const m = new Map<string, number>()
    for (const p of places) m.set(p.cardId, (m.get(p.cardId) ?? 1) + 1)
    return m
  }, [places])
  // What the fill brings (evidence, a competitor's features) stands soft on the cards until it's here (D-466).
  const filling = !useWhole()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `look` says the types and currency the facts are read through
  const facts = useMemo(() => factsOf(cards, { evidence, competitorFeatures, edges, listRows, all }, tally, spread, filling), [cards, evidence, competitorFeatures, edges, listRows, all, tally, spread, filling, look])
  // Links follow what's moving (dragged, with a selection, carried by a section: `dragShift`, D-358's one move).
  const shift = useCanvasView((s) => (live ? s.dragShift : null))
  const folds = useMemo(() => foldsOf(cards, edges), [cards, edges])
  useEffect(() => void (!partsSaid.on && live && cards.some((c) => !typeCan(c.type, 'holds') && folds.rows.has(c.id)) && ((partsSaid.on = true), learn('parts-folded'))), [live, cards, folds])
  // What each card's face lists inside it: a competitor's features, an own type's rows (phase 4.2) grouped under its
  // choice, the rest of their values the word after the name.
  const featuresOf = useMemo(() => {
    const m = new Map<string, FaceRow[]>()
    for (const f of competitorFeatures) m.set(f.competitorId, [...(m.get(f.competitorId) ?? []), f])
    const typeOf = new Map(cards.map((c) => [c.id, c.type]))
    for (const r of listRows ?? []) {
      const list = faceList(typeOf.get(r.cardId) ?? '')
      // Like a competitor, its features are its face; its own list's rows stay in its panel (D-525).
      if (!list || list.matches) continue
      const v = (k: string) => (r.values[k] === undefined || r.values[k] === '' ? '' : String(r.values[k]))
      const row: FaceRow = { id: r.id, name: rowName(r), category: list.groupBy ? v(list.groupBy) || undefined : undefined, availability: (list.fields ?? []).filter((f) => f.key !== list.groupBy).map((f) => v(f.key)).filter(Boolean).join(' · ') || undefined, createdAt: r.createdAt ?? 0 }
      m.set(r.cardId, [...(m.get(r.cardId) ?? []), row])
    }
    return m
  }, [competitorFeatures, listRows, cards])
  const matched = useMemo(() => new Set(competitorFeatures.filter((f) => f.ours).map((f) => f.id)), [competitorFeatures])
  const hoverId = useCanvasView((s) => (live ? s.cardHovered : null))
  // A competitor is open while hovered and while it's selected (the user).
  const selId = useCanvasView((s) => (live ? s.cardSelected : null))
  const openIds = new Set([hoverId, selId].filter((x): x is string => !!x))
  const linking = useCanvasView((s) => (live ? s.linking : null))
  // Where each card is drawn, and how tall: a folded feature holds its parts, a hovered competitor its features (only
  // while cards show everything); a folded part is its row in the feature that holds it.
  const landing = useCanvasView((s) => (live ? s.landing : NO_LIVE))
  const at = (c: Card): [number, number] => landing[c.id] ?? (shift?.ids.includes(c.id) ? [c.x + shift.dx, c.y + shift.dy] : [c.x, c.y])
  const heightOf = (c: Card) => {
    if (detail !== 'full') return CARD.h
    const rows = folds.rows.get(c.id)
    if (rows) return foldedHeight(rows.length)
    const list = !!faceList(c.type) && openIds.has(c.id) ? featuresOf.get(c.id) : undefined
    const kind = faceList(c.type)
    return list?.length ? openHeight(byCategory(list, kind?.groupBy ? kind.fields?.find((f) => f.key === kind.groupBy)?.options : undefined)) : CARD.h
  }
  const boxOf = (c: Card, depth = 0): Box => {
    const holder = folds.hidden.get(c.id)
    const parent = holder ? cards.find((k) => k.id === holder) : undefined
    if (parent && depth < 8) {
      // Inside something itself folded away (a part of a feature in a package): where that is.
      if (folds.hidden.has(parent.id)) return boxOf(parent, depth + 1)
      const [px, py] = at(parent)
      const rows = folds.rows.get(parent.id)!
      const i = rows.findIndex((r) => r.card.id === c.id)
      return detail === 'full' ? partRowBox({ x: px, y: py, w: cardWidth(parent.type), h: heightOf(parent) }, i, rows[i].depth) : { x: px, y: py, w: cardWidth(c.type), h: CARD.h }
    }
    // An open holder (D-239, D-531): its band and its frame, its own size and round its members.
    if (holderOpen(c, folds) && depth < 8)
      return frameOf(c, at(c), (folds.members.get(c.id) ?? []).filter((m) => !folds.hidden.has(m.id) && kept.has(m.id)).map((m) => boxOf(m, depth + 1)))
    const [x, y] = at(c)
    return { x, y, w: cardWidth(c.type), h: heightOf(c) }
  }
  // The link being drawn from a `›`, from where its card is drawn (an unfolded package's band and frame too).
  const ghost = linking && !linking.over ? ghostOf(cards, linking, boxOf) : null
  // `part of` lines inside a fold are left out.
  // The plane's filter (D-233), in focus: the cards it keeps, the kinds of link it hides (still shown on the card
  // pointed at or selected, and the selected link).
  // The canvas's picture of the plane shows it as its filter says too.
  const [params] = useSearchParams()
  const filter = useFilter(live ? params.get('focus') : ((cards[0] && planeOf(cards[0])) ?? labels[0]?.pieceId ?? null))
  // What's there when the filter is set is what it narrows; a card or link added after it (yours or someone's) shows
  // anyway until the filter changes again (D-308).
  const ids = useRef<string[]>([])
  ids.current = [...cards.map((c) => c.id), ...edges.map((e) => e.id)]
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const before = useMemo(() => new Set(ids.current), [filter])
  const kept = useMemo(() => {
    const k = keep(cards, edges, filter)
    for (const c of cards) if (!before.has(c.id)) k.add(c.id)
    return k
  }, [cards, edges, filter, before])
  const shown = cards.filter((c) => kept.has(c.id))
  const lit = useCanvasView((s) => (live ? [s.cardHovered, s.cardSelected, ...s.cardMulti, s.linking?.from].filter(Boolean).join(' ') : ''))
  const linkSel = useCanvasView((s) => (live ? s.linkSelected : null))
  const opened = useCanvasView((s) => (live ? openedCard(s) : null))
  // What a card is folded into, all the way out (itself when it isn't).
  const outer = (id: string) => {
    let at = id
    for (let i = 0; i < 12 && folds.hidden.has(at); i++) at = folds.hidden.get(at)!
    return at
  }
  // With a card's panel open (D-516): what it's tied to, as drawn (folded away, what it's in), and a package's members.
  const tied = new Set(opened ? [opened, ...edges.flatMap((e) => (e.fromId === opened ? [e.toId] : e.toId === opened ? [e.fromId] : [])), ...(folds.members.get(opened) ?? []).map((m) => m.id)].map(outer) : [])
  const links = drawLinks(
    shown,
    edges,
    boxOf,
    (e) =>
      // Both ends folded into the same thing (a feature's parts, a package's cards, D-240): inside it, not drawn.
      outer(e.fromId) === outer(e.toId) ||
      (filter.links.includes(linkGroup(e.kind)) && before.has(e.id) && e.id !== linkSel && !lit.includes(e.fromId) && !lit.includes(e.toId)),
  )
  // Cards inside an unfolded package's frame that aren't in it (D-242): drawn faint, so the frame says who's in.
  const outsiders = new Set<string>()
  for (const p of shown) {
    if (!holderOpen(p, folds) || folds.hidden.has(p.id)) continue
    const f = boxOf(p)
    const inside = new Set([p.id, ...(folds.members.get(p.id) ?? []).map((m) => m.id)])
    for (const c of shown) {
      if (inside.has(c.id) || folds.hidden.has(c.id) || holderOpen(c, folds)) continue
      const b = boxOf(c)
      if (b.x < f.x + f.w && b.x + b.w > f.x && b.y < f.y + f.h && b.y + b.h > f.y) outsiders.add(c.id)
    }
  }
  // What a section here carries, built only when one is dragged (each card's spot ref).
  const carry = () => cards.map((c) => ({ id: c.id, ref: spotRef(wid, c), ...cardBoxOf(c) }))
  // The cards there when this opened are just there in focus (the plane's own picture was already showing them); on the
  // canvas they build up with the page. Any card after that builds up as it arrives.
  const [first] = useState(() => new Set(cards.map((c) => c.id)))
  // What a card carries when it moves: what's folded into it, all the way down (a package's members and their parts).
  const carriedBy = (id: string): Card[] => {
    const out: Card[] = []
    const walk = (i: string, depth: number) => {
      for (const r of folds.rows.get(i) ?? []) if (depth < 8) (out.push(r.card), walk(r.card.id, depth + 1))
    }
    walk(id, 0)
    return out
  }
  if (live) onPlane.carried = (ids) => ids.flatMap((id) => carriedBy(id).map((c) => c.id))
  // The selection (D-227, D-229) moves as one: what's on this plane, cards and text, and what a folded card carries.
  // Only the plane in focus says what's on it; the pictures on the canvas don't.
  if (live) onPlane.labels = new Set(labels.map((l) => l.id))
  if (live) onPlane.items = (ids) => {
    const all = new Set(ids)
    for (const id of ids) for (const r of folds.rows.get(id) ?? []) all.add(r.card.id)
    // Each one's document only once it's written (drawn in the onboarding's demo, which has no Firestore, D-315).
    return [
      ...cards.filter((c) => all.has(c.id)).map((c) => ({ id: c.id, get ref() { return spotRef(wid, c) }, x: c.x, y: c.y })),
      ...labels.filter((l) => all.has(l.id)).map((l) => ({ id: l.id, get ref() { return labelRef(wid, l.id) }, x: l.x, y: l.y })),
    ]
  }
  // Into or out of a holder by a drag (D-531). Each frame as it stood before the drag; what's let go is where the drag
  // leaves it. A card goes into the smallest open frame it lies wholly inside, and comes out of its holder's frame once
  // wholly outside it; what moves with its holder, or is folded into something, stays as it is.
  if (live) onPlane.regroup = (ids, dx, dy) => {
    const moving = new Set(ids)
    const holderOf = new Map<string, Card>()
    for (const p of shown) for (const m of folds.members.get(p.id) ?? []) holderOf.set(m.id, p)
    // A box as drawn before the drag (the shift drawn taken off what moves).
    const drawn = (c: Card) => (shift?.ids.includes(c.id) ? [shift.dx, shift.dy] : [0, 0])
    const still = (c: Card): Box => {
      const b = boxOf(c)
      const [sx, sy] = drawn(c)
      return { ...b, x: b.x - sx, y: b.y - sy }
    }
    const frameBefore = (p: Card) => frameOf(p, [p.x, p.y], (folds.members.get(p.id) ?? []).filter((m) => !folds.hidden.has(m.id) && kept.has(m.id)).map(still))
    const open = shown.filter((p) => holderOpen(p, folds) && !folds.hidden.has(p.id) && !moving.has(p.id))
    const frames = new Map(open.map((p) => [p.id, frameBefore(p)]))
    const next = new Map<string, string[]>()
    const members = (p: Card) => next.get(p.id) ?? [...((p.memberIds as string[] | undefined) ?? [])]
    const into = new Set<string>()
    for (const c of shown) {
      if (!moving.has(c.id) || folds.hidden.has(c.id)) continue
      const was = holderOf.get(c.id)
      if (was && moving.has(was.id)) continue
      // Where it's let go: its box before the drag, moved by the step given.
      const b = still(c)
      const l = { x: b.x + dx, y: b.y + dy, w: b.w, h: b.h }
      const holds = (f: Box) => l.x >= f.x && l.y >= f.y && l.x + l.w <= f.x + f.w && l.y + l.h <= f.y + f.h
      const apart = (f: Box) => l.x >= f.x + f.w || l.x + l.w <= f.x || l.y >= f.y + f.h || l.y + l.h <= f.y
      const to = open
        .filter((p) => p.id !== c.id && holds(frames.get(p.id)!) && !carriedBy(c.id).some((k) => k.id === p.id))
        .sort((a, z) => frames.get(a.id)!.w * frames.get(a.id)!.h - frames.get(z.id)!.w * frames.get(z.id)!.h)[0]
      if (to && to.id !== was?.id) {
        if (was) next.set(was.id, members(was).filter((m) => m !== c.id))
        next.set(to.id, [...members(to), c.id])
        into.add(to.id)
      } else if (!to && was && frames.has(was.id) && apart(frames.get(was.id)!)) next.set(was.id, members(was).filter((m) => m !== c.id))
    }
    return [...next].map(([holder, memberIds]) => ({ holder, memberIds, into: into.has(holder) }))
  }
  if (live) onPlane.boxes = () => [
    ...shown.filter((c) => !folds.hidden.has(c.id)).map((c) => ({ id: c.id, box: boxOf(c) })),
    ...labels.map((l) => ({ id: l.id, box: labelBox(l) })),
  ]
  usePlaneKeys(live, editor, cards, labels, edges)
  // What a box drawn on the plane touches (PlaneCards' boxSelect): an open holder only when all of it is in the box
  // (its frame round the cards would take it every time). `whole`, a holder's frame drawn (D-531): the cards wholly
  // inside, no text, none that a holder also inside holds.
  if (live) onPlane.hit = ({ l, t, r: rr, b }, whole) => {
    const touches = (q: { x: number; y: number; w: number; h: number }) => q.x < rr && q.x + q.w > l && q.y < b && q.y + q.h > t
    const inside = (q: { x: number; y: number; w: number; h: number }) => q.x >= l && q.x + q.w <= rr && q.y >= t && q.y + q.h <= b
    if (whole) {
      const ids = shown.filter((c) => !folds.hidden.has(c.id) && inside(boxOf(c))).map((c) => c.id)
      const held = new Set(ids.flatMap((id) => (folds.members.get(id) ?? []).map((m) => m.id)))
      return ids.filter((id) => !held.has(id))
    }
    return [
      ...shown.filter((c) => !folds.hidden.has(c.id) && (holderOpen(c, folds) ? inside(boxOf(c)) : touches(boxOf(c)))).map((c) => c.id),
      ...labels.filter((x) => touches(labelBox(x))).map((x) => x.id),
    ]
  }
  return (
    <>
      <TextItems labels={labels} layer="frames" live={live} editor={editor} zoom={zoom} carry={carry} />
      <LinkLines links={links} live={live} zoom={zoom} ghost={ghost} />
      {shown.map((c) => (
        <CardBox
          key={c.id}
          card={c}
          facts={facts.get(c.id)}
          look={look}
          detail={detail}
          zoom={zoom}
          live={live}
          editor={editor}
          // Not in the finder's preview (D-236): it's drawn as it'll be, already there.
          arrive={!still && !(live && first.has(c.id))}
          h={heightOf(c)}
          tuck={folds.hidden.has(c.id) ? boxOf(c) : null}
          dim={outsiders.has(c.id)}
          tied={tied.has(c.id)}
          parts={folds.count.get(c.id) ?? 0}
          rows={folds.rows.get(c.id)}
          carries={carriedBy(c.id)}
          place={holderOpen(c, folds) ? boxOf(c) : undefined}
          members={typeCan(c.type, 'holds') ? folds.members.get(c.id) : undefined}
          counts={typeCan(c.type, 'holds') ? folds.count : undefined}
          features={!!faceList(c.type) ? featuresOf.get(c.id) : undefined}
          matched={matched}
          open={!!faceList(c.type) && openIds.has(c.id) && detail === 'full'}
          filling={filling}
        />
      ))}
      <LinkChips links={links} live={live} editor={editor} zoom={zoom} />
      {box && (
        <BoxSelect x={Math.min(box.x0, box.x1)} y={Math.min(box.y0, box.y1)} w={Math.abs(box.x1 - box.x0)} h={Math.abs(box.y1 - box.y0)} zoom={zoom} />
      )}
      <TextItems labels={labels} layer="text" live={live} editor={editor} zoom={zoom} carry={carry} />
      {live && <GuideLines zoom={zoom} />}
    </>
  )
}

const NO_LIVE: Record<string, [number, number]> = {}

// The guides while something is dragged (D-231): thin magenta lines at the screen's 1 px, over everything.
function GuideLines({ zoom }: { zoom: number }) {
  const shown = useGuides((s) => s.shown)
  return (
    <>
      {shown.map((g, i) => (
        <i
          key={i}
          className={styles.guide}
          data-screen-sized
          style={
            g.axis === 'x'
              ? { left: g.at - 0.5 / zoom, top: g.from, width: 1 / zoom, height: g.to - g.from }
              : { top: g.at - 0.5 / zoom, left: g.from, height: 1 / zoom, width: g.to - g.from }
          }
        />
      ))}
    </>
  )
}

// Keys for the selection on a focused plane (D-227, D-229), heard before the canvas's own (capture): Escape lets go of
// several, Delete takes them all away, the arrows nudge a grid step (shift: four), ⌘C / ⌘V / ⌘D copy, paste and
// duplicate within this tab (pasted a step further each time, with the links between the cards, selected).
function usePlaneKeys(live: boolean, editor: boolean, cards: Card[], labels: Label[], edges: import('../../../data/edges').Edge[]) {
  const { wid, places, pieces } = useWs()
  // Every card, read when pasting the same ones (D-290).
  const wsNow = useWsNow()
  const now = useRef({ cards, labels, edges, editor, places, pieces })
  now.current = { cards, labels, edges, editor, places, pieces }
  useEffect(() => {
    if (!live) return
    const onKey = (e: KeyboardEvent) => {
      // Already heard (the Escape stack closed what was on top, D-359): one key does one thing.
      if (e.defaultPrevented || keysTaken(e.target, { docked: true })) return
      const { cards, labels, edges, editor, places, pieces } = now.current
      const { cardMulti } = useCanvasView.getState()
      const ids = selectedIds()
      const picked = cards.filter((c) => ids.includes(c.id))
      const texts = labels.filter((l) => ids.includes(l.id))
      const stop = () => (e.preventDefault(), e.stopImmediatePropagation())
      const mod = e.metaKey || e.ctrlKey
      const plane = focusNow()
      const paste = () => {
        if (!plane || (!clipboard.cards.length && !clipboard.labels.length)) return
        stop()
        clipboard.pasted++
        const by = clipboard.pasted * 2 * GRID
        setSelection(pasteCopies(wid, plane, [by, by]))
      }
      if (e.key === 'Escape' && cardMulti.length) return (stop(), setSelection([]))
      // Snapping and guides, on and off (D-231).
      if (!mod && !e.altKey && (e.key === 'g' || e.key === 'a')) {
        stop()
        const on = e.key === 'g' ? toggleSnap() : toggleGuides()
        return useHistory.getState().say(`${e.key === 'g' ? 'snapping to the grid' : 'alignment guides'} ${on ? 'on' : 'off'}`)
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && cardMulti.length && editor) {
        stop()
        setSelection([])
        const plane = focusNow()
        return plane ? deleteHere(wid, plane, picked, { edges, places, pieces }, texts) : undefined
      }
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] as [number, number] | undefined
      if (step && ids.length && editor && !mod) {
        stop()
        const by = (e.shiftKey ? 4 : 1) * GRID
        const items = onPlane.items(ids)
        return void moveMany(
          `nudge ${items.length > 1 ? `${items.length} things` : 'it'}`,
          items.map((i) => ({ ref: i.ref, from: { x: i.x, y: i.y }, to: { x: i.x + step[0] * by, y: i.y + step[1] * by } })),
        )
      }
      if (!mod) return
      const key = e.key.toLowerCase()
      // ⇧⌘V: the same cards, not copies (D-290).
      if (key === 'v' && editor && e.shiftKey) return plane && clipboard.cards.length + clipboard.labels.length ? (stop(), pasteSame(wid, plane, { cards: wsNow().cards, places, edges })) : undefined
      if (key === 'v' && editor) return paste()
      if (!picked.length && !texts.length) return
      if (key === 'c') {
        stop()
        copyThese(picked, texts, edges)
      }
      if (key === 'd' && editor && plane) {
        stop()
        setSelection(copyCards(wid, plane, picked, edges, [2 * GRID, 2 * GRID], texts))
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [live, wid])
}

type BoxProps = {
  card: Card
  facts?: Facts
  // The types and currency its face is read through (D-536): changed, it draws again.
  look?: string
  detail: Detail
  zoom: number
  live: boolean
  editor: boolean
  arrive: boolean
  // Its height (it grows to hold what's inside it), and for a folded part the row it's tucked into.
  h: number
  tuck: Box | null
  // A feature's parts (all the way down); its folded rows; the parts a folded one carries when dragged.
  parts: number
  rows?: { card: Card; depth: number }[]
  carries: Card[]
  // What its face lists (a competitor's features, an own type's rows), which match ours, and whether it's open (hovered).
  features?: FaceRow[]
  matched: Set<string>
  open: boolean
  // In an unfolded package's frame but not in it (D-242).
  dim?: boolean
  tied?: boolean
  // The workspace's fill still coming: its evidence and features stand soft (D-466).
  filling?: boolean
  // An unfolded package (D-239): its box (band and frame round its members), and its members.
  place?: Box
  members?: Card[]
  // How many parts each card has (a folded package's members say what they hold).
  counts?: Map<string, number>
}

function CardBoxOf(props: BoxProps) {
  if (props.place && typeCan(props.card.type, 'holds')) return <PackageFrame {...props} place={props.place} />
  return <CardBody {...props} />
}

// A card pointed at, and no longer (the one hovered, D-225).
const hoverOf = (live: boolean, id: string) =>
  live ? { onPointerEnter: () => useCanvasView.setState({ cardHovered: id }), onPointerLeave: () => useCanvasView.getState().cardHovered === id && useCanvasView.setState({ cardHovered: null }) } : {}
// One card picked alone, its panel open.
const selectOne = (id: string) => useCanvasView.setState({ cardSelected: id, cardMulti: [], labelSelected: null, linkSelected: null })

// The same value: the same thing, or lists and plain objects holding the same (two levels down: a card's facts hold its
// tasks' counts). The plane builds its cards' props again on every change; a card whose props hold the same doesn't draw.
function same(a: unknown, b: unknown, depth = 2): boolean {
  if (a === b) return true
  if (!depth || !a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i], depth - 1))
  if (Object.getPrototypeOf(a) !== Object.prototype || Object.getPrototypeOf(b) !== Object.prototype) return false
  const ka = Object.keys(a)
  return ka.length === Object.keys(b).length && ka.every((k) => same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], depth - 1))
}
const sameProps = (a: BoxProps, b: BoxProps) => (Object.keys(a) as (keyof BoxProps)[]).every((k) => same(a[k], b[k])) && Object.keys(a).length === Object.keys(b).length

// One card on a plane: drawn again only when what it shows changed (one card's title changing draws that card).
const CardBox = memo(CardBoxOf, sameProps)

// Pressed on a `›` and dragged onto another card (D-152, D-207): a link from `card` to it. `origin` is where the box the
// handle sits in starts on the plane (a card's place, an unfolded package's frame).
function linkFrom(e: ReactPointerEvent<HTMLSpanElement>, wid: string, card: Card, origin: [number, number], zoom: number, now: () => { cards: Card[]; edges: Edge[] }) {
  if (e.button !== 0) return
  e.stopPropagation()
  e.preventDefault()
  const box = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect()
  const toPlane = (ev: { clientX: number; clientY: number }): [number, number] => [origin[0] + (ev.clientX - box.left) / zoom, origin[1] + (ev.clientY - box.top) / zoom]
  const overAt = (ev: { clientX: number; clientY: number }) => {
    const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-target^="card:"]')?.dataset.target?.slice(5)
    return hit && hit !== card.id ? hit : null
  }
  useCanvasView.setState({ linking: { from: card.id, to: toPlane(e), over: null }, linkSelected: null })
  const move = (ev: PointerEvent) => useCanvasView.setState({ linking: { from: card.id, to: toPlane(ev), over: overAt(ev) } })
  const up = (ev: PointerEvent) => {
    const over = ev.type === 'pointerup' ? overAt(ev) : null
    useCanvasView.setState({ linking: null })
    const { cards, edges } = now()
    const other = over && cards.find((c) => c.id === over)
    if (!other) return
    // One link between two cards from the handle: an existing one is selected instead.
    const was = edges.find((x) => (x.fromId === card.id && x.toId === other.id) || (x.fromId === other.id && x.toId === card.id))
    if (was) return useCanvasView.setState({ linkSelected: was.id, cardSelected: null, labelSelected: null })
    const id = createEdge(wid, card, other, linkKindFor(card.type, other.type))
    useCanvasView.setState({ linkSelected: id, linkLabelling: true, cardSelected: null, labelSelected: null })
  }
  pressDrag(move, up)
}

// The `›` beside a card or a package's band while it's pointed at: dragged to another card, a link (D-508: a package's
// band has it as a card has).
function LinkHandle({ linking, onPointerDown }: { linking: boolean; onPointerDown: (e: ReactPointerEvent<HTMLSpanElement>) => void }) {
  return (
    <span className={styles.handle} data-linking={linking || undefined} onPointerDown={onPointerDown} aria-label="Drag to another card to link" title="drag to another card to link them">
      <NextIcon />
    </span>
  )
}

// An unfolded package (D-239): no card, a frame round its members and a band over it that is the package (its name,
// rating, a cell per member, `[−]` to fold them in). The band takes the pointer (select, drag them all, its `›`); the
// frame lets it through to the cards and the plane.
function PackageFrame({ card, facts, zoom, live, editor, place, tied, members = [] }: BoxProps & { place: Box }) {
  const { wid } = useWs()
  // Its own thread only: a message elsewhere doesn't draw it again (D-287).
  const thread = useThreadOn(live ? card.id : null)
  const selected = useCanvasView((s) => live && (s.cardSelected === card.id || s.cardMulti.includes(card.id)))
  const hovered = useCanvasView((s) => live && s.cardHovered === card.id)
  const peers = usePeersOn(card.id, planeOf(card))
  const [pressed, setPressed] = useState(false)
  // Resized from its handles (D-531): where it's held meanwhile.
  const [held, setHeld] = useState<Box | null>(null)
  const [sizing, setSizing] = useState<Handle | null>(null)
  const frame = held ?? place
  // Its members carry it: `place` already follows them while they're dragged.
  const [x, y] = [frame.x, frame.y]
  // From any corner or edge while selected, in edit: snapped, alt free; never smaller than what it holds nor than the
  // least a frame is. One undo step.
  const resize = (handle: Handle, e: ReactPointerEvent<HTMLElement>) => {
    if (!live || !editor || e.button !== 0) return
    e.stopPropagation()
    setSizing(handle)
    const [sx, sy] = [e.clientX, e.clientY]
    const from = { ...place }
    const ids = new Set(members.map((m) => m.id))
    const inside = onPlane.boxes().filter((b) => ids.has(b.id)).map((b) => b.box)
    const round = inside.length ? boundsOf(inside) : null
    let to: Box | null = null
    pressDrag(
      (ev) => {
        const at = (v: number) => (ev.altKey || !useGuides.getState().snap ? Math.round(v) : snap(v))
        const b = resizedBox(from, handle, (ev.clientX - sx) / zoom, (ev.clientY - sy) / zoom, at, { w: HOLDER_PX.minW, h: HOLDER_PX.minH })
        to = round ? boundsOf([b, round]) : b
        setHeld(to)
      },
      () => {
        setSizing(null)
        if (!to) return
        void resizeHolder(wid, card, to).finally(() => setHeld(null))
      },
    )
  }
  const press = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!live || e.button !== 0) return
    e.stopPropagation()
    if (e.shiftKey) return toggleSelected(card.id)
    setSelection([card.id])
    if (!editor) return
    holdCard(card.id)
    setPressed(true)
    // Itself (its frame's top-left, D-531), its members and what they carry; an empty one alone.
    const ids = members.map((m) => m.id)
    startGroupDrag(e, zoom, members[0] ?? card, () => (setPressed(false), dropCard(card.id)), [card.id, ...ids, ...onPlane.carried(ids)], heldAt(e, place.x, place.y, zoom), card.id)
  }
  // Dragged by its band, or carried whole by what holds it (a package it's in, D-291): the frame and band go 0.8 round
  // the point held with its members, as one; its marks where it lands only when it's the one dragged. A package inside
  // it has no place of its own, so its members stand for it. `place` is already where they land, so the frame goes back
  // by the snapped step and on by the free one.
  const shift = useCanvasView((s) => {
    const d = s.dragShift
    if (!live || !d?.shrink) return null
    const whole = members.some((m) => !typeCan(m.type, 'holds')) && members.every((m) => typeCan(m.type, 'holds') || d.ids.includes(m.id))
    return d.lead === card.id || whole ? d : null
  })
  const lead = shift?.lead === card.id
  const carried = shift ? carriedStyle(shift, [x - shift.dx, y - shift.dy]) : undefined
  const fold = () => void foldPackage(wid, card, [snap(place.x), snap(place.y)])
  const now = useWsNow()
  const linkingFrom = useCanvasView((s) => live && s.linking?.from === card.id)
  // What's dragged goes into it if let go now (D-531).
  const over = useCanvasView((s) => live && s.dropInto === card.id)
  return (
    <>
      <div
        className={styles.pkg}
        data-over={over || undefined}
        style={{ left: x, top: y, width: frame.w, height: frame.h, ['--type' as string]: CARD_TONE[card.type], ...carried }}
        data-selected={selected || undefined}
        data-pressed={pressed || undefined}
        data-dragging={!!carried || undefined}
        data-tied={tied || undefined}
        data-target={`card:${card.id}`}
      >
        <PackageBand
          className={styles.band}
          data-learn="package-band"
          card={card}
          facts={facts}
          members={members}
          editor={editor}
          onFold={fold}
          onPointerDown={press}
          {...hoverOf(live, card.id)}
        >
          {/* Its `›`, as a card's (D-508): from the band, which starts where the frame does. */}
          {live && editor && !carried && (hovered || linkingFrom) && <LinkHandle linking={linkingFrom} onPointerDown={(e) => linkFrom(e, wid, card, [x, y], zoom, now)} />}
        </PackageBand>
        <div className={styles.frame}>{!members.length && <span className={styles.dropHere}>drop cards here</span>}</div>
        {live && (
          <Marks
            zoom={zoom}
            tier="l"
            short={Math.min(frame.w, frame.h)}
            hover={hovered}
            selected={selected}
            pressed={pressed}
            dragging={!!carried}
            peers={peers}
            handles={selected && editor && !carried ? EVERY_HANDLE : undefined}
            onHandle={resize}
            resizing={sizing}
          />
        )}
        {live && <ThreadChip wid={wid} thread={thread} zoom={zoom} />}
      </div>
      {carried && lead && <Landing x={x} y={y} w={place.w} h={place.h} zoom={zoom} tier="l" tone={CARD_TONE[card.type]} />}
    </>
  )
}

function CardBody({ card, facts, detail, zoom, live, editor, arrive, h, tuck, parts, rows, carries, features, matched, open, counts, dim, tied, filling }: BoxProps) {
  const { wid } = useWs()
  // Its own thread only: a message elsewhere doesn't draw the card again (D-287).
  const thread = useThreadOn(live ? card.id : null)
  // Every card and link only when a link is drawn from it: read then, so a card doesn't draw again when another changes.
  const now = useWsNow()
  const face = useRef<HTMLDivElement>(null)
  const revealed = useRevealed()
  useLayoutEffect(() => {
    if (arrive && face.current && !isReducedMotion()) face.current.style.clipPath = CELLS_SHUT
    // On mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (!arrive || !revealed || !face.current) return
    return runCells(face.current, 'enter', 0, 320)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealed])
  const [pressed, setPressed] = useState(false)
  // A number its type counts, pressed (D-536): which, and where its list opens.
  const [counting, setCounting] = useState<{ i: number; at: readonly [number, number] } | null>(null)
  const counted = counting ? facts?.counted?.[counting.i] : undefined
  const selected = useCanvasView((s) => live && (s.cardSelected === card.id || s.cardMulti.includes(card.id)))
  // Moved (by itself, with a selection, or carried by what holds it: a section, a package, D-188, D-229): where it lands.
  const shift = useCanvasView((s) => (s.dragShift && s.dragShift.ids.includes(card.id) ? s.dragShift : null))
  // Let go: held where it was let go until its data's back (D-229).
  const landing = useLanding(card.id, card.x, card.y)
  const [x, y] = landing ?? [card.x + (shift?.dx ?? 0), card.y + (shift?.dy ?? 0)]
  const hovered = useCanvasView((s) => live && s.cardHovered === card.id)
  const peers = usePeersOn(card.id, planeOf(card))
  const target = useCanvasView((s) => live && s.linking?.over === card.id)
  const linkingFrom = useCanvasView((s) => live && s.linking?.from === card.id)

  const press = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!live || e.button !== 0) return
    // The plane would pan.
    e.stopPropagation()
    // Shift: in or out of the selection, no drag (D-227).
    if (e.shiftKey) return toggleSelected(card.id)
    // Pressed inside a selection, the whole of it moves (D-229); otherwise this card alone is picked.
    if (useCanvasView.getState().cardMulti.includes(card.id)) {
      if (!editor) return
      setPressed(true)
      return startGroupDrag(e, zoom, card, () => setPressed(false))
    }
    holdCard(card.id)
    setSelection([card.id])
    setPressed(true)
    // By itself (D-358's one move): with what's folded into it (D-164), lined up by its own box (its parts are inside
    // it), its marks where it lands; a viewer's press only selects it.
    const spot = (c: Card) => ({ id: c.id, get ref() { return spotRef(wid, c) }, x: c.x, y: c.y })
    startMove(e, zoom, {
      from: card,
      items: editor ? [spot(card), ...carries.map(spot)] : [],
      box: { x: card.x, y: card.y, w: cardWidth(card.type), h },
      lead: card.id,
      what: 'move a card',
      // Its own op (moveCard, moveCards: their undo words), as before the one move.
      commit: (dx, dy, regroup) => (carries.length ? moveCards(wid, [card, ...carries].map((c) => ({ card: c, to: [c.x + dx, c.y + dy] as [number, number] })), regroup) : moveCard(wid, card, [card.x + dx, card.y + dy], regroup)),
      onEnd: () => (setPressed(false), dropCard(card.id)),
    })
  }

  // The `›` (D-152, D-207): pressed and dragged onto another card, a link from this one to it.
  const startLink = (e: ReactPointerEvent<HTMLSpanElement>) => linkFrom(e, wid, card, [card.x, card.y], zoom, now)

  // The face, small, under the pointer: from where it lands (the box) to where it is, 0.8 round the point held, alone or
  // with a selection; its marks on `<Landing>` meanwhile (D-265). `lifted`: it's the one held (it leads the move).
  const carried = carriedStyle(shift, [card.x, card.y])
  const moving = !!carried
  const lifted = moving && shift?.lead === card.id
  // A folded part shrinks into its row in the feature that holds it, and grows back out of it.
  const tucked = tuck ? { transform: `translate(${tuck.x - x}px, ${tuck.y - y}px) scale(${tuck.w / cardWidth(card.type)}, ${tuck.h / CARD.h})` } : undefined

  return (
    <>
      <div
        className={styles.box}
        data-learn="card"
        style={{ left: x, top: y, width: cardWidth(card.type), height: h, ['--type' as string]: CARD_TONE[card.type], ...tucked }}
        data-type={card.type}
        data-tucked={tuck ? true : undefined}
        data-open={open && !lifted ? true : undefined}
        aria-hidden={tuck ? true : undefined}
        data-selected={selected || undefined}
        data-pressed={pressed || moving || undefined}
        data-dragging={moving || undefined}
        data-dim={dim || undefined}
        data-tied={tied || undefined}
        data-link-target={target || undefined}
        data-target={`card:${card.id}`}
        onPointerDown={press}
        {...hoverOf(live, card.id)}
      >
        <PlaneCard
          ref={face}
          className={styles.card}
          style={carried}
          card={card}
          facts={facts}
          detail={detail}
          editor={live && editor}
          parts={parts}
          rows={rows}
          inPkg={counts}
          features={features}
          matched={matched}
          open={open && !lifted}
          filling={filling}
          onFeature={(f) => useCanvasView.setState({ cardSelected: card.id, cfOpen: f.id, labelSelected: null, linkSelected: null })}
          onMember={(c) => useCanvasView.setState({ cardSelected: c.id, labelSelected: null, linkSelected: null })}
          onCount={live ? (i, at) => {
            const r = at.getBoundingClientRect()
            setCounting({ i, at: [r.left, r.bottom] })
          } : undefined}
          onFold={() => void (typeCan(card.type, 'holds') ? foldPackage(wid, card, null) : foldCard(wid, card, !card.folded))}
        />
        {counted && counting && (
          <CountList
            counted={counted}
            at={counting.at}
            onPick={(c) => selectOne(c.id)}
            onRows={() => selectOne(card.id)}
            onClose={() => setCounting(null)}
          />
        )}
        {live && <Marks zoom={zoom} short={Math.min(cardWidth(card.type), h)} tone="var(--type)" corner="var(--w-card-radius)" selected={selected} pressed={pressed} dragging={moving} target={target} peers={peers} />}
        {live && editor && !lifted && (hovered || linkingFrom) && (
          <LinkHandle linking={linkingFrom} onPointerDown={startLink} />
        )}
        {live && <ThreadChip wid={wid} thread={thread} zoom={zoom} />}
      </div>
      {/* Carried by what holds it (a section, a package), only that one's marks show where they land (D-291). */}
      {live && moving && (!shift?.lead || lifted) && <Landing x={x} y={y} w={cardWidth(card.type)} h={h} zoom={zoom} tone={CARD_TONE[card.type]} corner="var(--w-card-radius)" />}
    </>
  )
}
