// The right-click menu inside a focused plane (D-237; the old board's D-117), after D-193's `comment`: what can be done
// with what's under the pointer, or added where it is. A card: open (its panel), fold or unfold its parts, duplicate,
// change its type (its panel asks, D-499 step 3.5), copy, delete (one also on other planes: take off this plane, or delete everywhere, D-281); one in a selection of several does it to all of them. A link: its label, turn it round, its kind (the
// current one checked), remove. Text: edit, duplicate, copy, delete. Empty plane: a card of each type or text right
// there, and paste. Editors only for the changes; anyone can open.
import { cardsOn, elsewhere, type Place } from '../../../data/places'
import { addCard, copyCards, foldCard, foldPackage, type Card } from '../../../data/cards'
import { deleteEdge, reverseEdge, updateEdge, type Edge } from '../../../data/edges'
import { LINK_KINDS } from '../../../model/edges'
import { addLabel, deleteLabel, PARA_W, STICKY_W, type Label } from '../../../data/labels'
import { snap, GRID } from '../../../data/grid'
import { useCanvasView, USES_PAGE } from './viewStore'
import type { PromptEntry } from '../../../ui/foundation/promptModel'
import { BundlesIcon, CopyIcon, DeleteIcon, DuplicateIcon, EditIcon, FoldIcon, LinkIcon, MinusIcon, MoveIcon, OpenIcon, TurnRightIcon } from '../../../ui/icons/icons'
import { openBundles, openType } from '../bundles/bundlesAt'
import { TEXT_ICON } from '../../../ui/icons/kinds'
import { linkTone } from '../plane/PlaneLinks'
import { clipboard, copyThese, deleteHere, onPlane, groupThese, pasteCopies, pasteSame, selectedIds, setSelection } from './selection'
import { foldsOf } from '../../../model/cardInside'
import { bundleOf } from '../../../model/packs'
import { addableTypes, type CardTypeDef, holderType, holderTypes, firstOwnType, isKnownType, typeCan, typeDef, typeWord } from '../../../model/cardTypes'
import { TypeIcon } from '../../../ui/icons/types'
import { plural } from '../../../model/words'
import { createElement } from 'react'

// A menu row's drawn icon (D-482).
const icon = (C: () => React.ReactElement) => createElement(C)


type Ctx = {
  wid: string
  plane: string
  editor: boolean
  cards: Card[]
  labels: Label[]
  edges: Edge[]
  // Cards on planes besides their home (D-281): Delete takes those off this plane; delete everywhere takes their places.
  places: Place[]
  // The pieces, for the planes' names a card is still on.
  pieces: { id: string; name?: string }[]
  // Who's writing (a sticky note is signed).
  me: { uid?: string; author: string }
  // Where the pointer is, in the plane's px, and on the screen (client px).
  at: [number, number]
  screen: [number, number]
  // How many parts a card has (folding).
  parts: (id: string) => number
  // Every card of the workspace (a package is named after how many there are).
  all: Card[]
}

const by2 = (): [number, number] => [2 * GRID, 2 * GRID]

// Cards also on other planes, deleted from all of them: through the hazard confirm (D-281).
const everywhere = (c: Ctx, list: Card[]): PromptEntry => ({
  key: 'everywhere',
  label: 'delete everywhere',
  icon: icon(DeleteIcon),
  danger: true,
  onSelect: () => useCanvasView.setState({ deleting: { ids: list.map((x) => x.id), plane: c.plane } }),
})

// What's done to a selection of several when the thing right-clicked is in it.
function several(c: Ctx, n: number): PromptEntry[] {
  const ids = selectedIds()
  const picked = c.cards.filter((x) => ids.includes(x.id))
  const texts = c.labels.filter((x) => ids.includes(x.id))
  const packable = picked
  const shared = picked.filter((x) => elsewhere(x, c.places, c.plane).length)
  return [
    { key: 'sel', heading: `${n} selected` },
    { key: 'copy', label: 'copy them', quick: true, icon: icon(CopyIcon), onSelect: () => copyThese(picked, texts, c.edges) },
    ...(c.editor
      ? [
          // Grouped in any type that holds cards (D-531), each a face in its colour.
          ...(packable.length && holderTypes().length
            ? [
                { key: 'group', heading: 'group as' },
                ...holderTypes().map((t) => ({ ...typeFace(t), group: undefined, key: t.id === holderType().id ? 'pkg' : `group-${t.id}`, onSelect: () => setSelection([groupThese(c.wid, t.id, packable)]) })),
                { key: 'acts', heading: '' },
              ]
            : []),
          { key: 'dup', label: 'duplicate them', quick: true, icon: icon(DuplicateIcon), letter: 'd', onSelect: () => setSelection(copyCards(c.wid, c.plane, picked, c.edges, by2(), texts)) },
          {
            key: 'del',
            label: shared.length ? (shared.length === n ? `take ${n} off this plane` : `remove ${n}`) : `delete ${n}`,
            icon: icon(shared.length ? MinusIcon : DeleteIcon),
            danger: !shared.length,
            onSelect: () => {
              setSelection([])
              deleteHere(c.wid, c.plane, picked, c, texts)
            },
          },
          ...(shared.length ? [everywhere(c, picked)] : []),
        ]
      : []),
  ]
}

function cardItems(c: Ctx, id: string): PromptEntry[] {
  const card = c.cards.find((x) => x.id === id)
  if (!card) return []
  const { cardMulti } = useCanvasView.getState()
  if (cardMulti.length > 1 && cardMulti.includes(id)) return several(c, cardMulti.length)
  const parts = c.parts(id)
  return [
    { key: 'open', label: 'open', quick: true, icon: icon(OpenIcon), letter: 'o', onSelect: () => setSelection([id]) },
    ...(c.editor && parts && typeCan(card.type, 'holds')
      ? [
          {
            key: 'fold',
            label: card.folded ? `lay out its ${parts}` : `fold its ${parts} in`,
            icon: icon(FoldIcon),
            onSelect: () => {
              const box = onPlane.boxes().find((b) => b.id === id)?.box
              void foldPackage(c.wid, card, card.folded ? null : [snap(box?.x ?? card.x), snap(box?.y ?? card.y)])
            },
          },
        ]
      : c.editor && parts
      ? [{ key: 'fold', label: `${card.folded ? 'unfold' : 'fold'} ${plural(parts, 'part')}`, icon: icon(FoldIcon), onSelect: () => void foldCard(c.wid, card, !card.folded) }]
      : []),
    { key: 'copy', label: 'copy', quick: true, icon: icon(CopyIcon), onSelect: () => copyThese([card], [], c.edges) },
    // Its type itself, in Bundles as the page with it picked (D-538 phase 2 step 4): `edit` only where it can be changed
    // (an editor, the workspace's own type), `see` otherwise; a card whose type is gone has none to open (another type is offered below).
    ...(!isKnownType(card.type)
      ? []
      : [{ key: 'type', label: c.editor && !typeDef(card.type).fixed ? 'edit its type…' : 'see its type…', icon: createElement(TypeIcon, { name: typeDef(card.type).icon }), tone: typeDef(card.type).tone, onSelect: () => openType(card.type, c.editor && !typeDef(card.type).fixed) }]),
    ...(c.editor
      ? [
          { key: 'dup', label: 'duplicate', quick: true, icon: icon(DuplicateIcon), letter: 'd', onSelect: () => setSelection(copyCards(c.wid, c.plane, [card], c.edges, by2())) },
          // Another type (D-499 step 3.5): its panel opens and asks first; a holder only another holder (model/retype.ts).
          { key: 'retype', label: 'change type…', icon: icon(MoveIcon), onSelect: () => (setSelection([id]), useCanvasView.setState({ retyping: id })) },
          ...(elsewhere(card, c.places, c.plane).length
            ? [
                { key: 'off', label: 'take it off this plane', icon: icon(MinusIcon), onSelect: () => deleteHere(c.wid, c.plane, [card], c) },
                everywhere(c, [card]),
              ]
            : [{ key: 'del', label: 'delete', icon: icon(DeleteIcon), danger: true, onSelect: () => deleteHere(c.wid, c.plane, [card], c) }]),
        ]
      : []),
  ]
}

function labelItems(c: Ctx, id: string): PromptEntry[] {
  const l = c.labels.find((x) => x.id === id)
  if (!l) return []
  const { cardMulti } = useCanvasView.getState()
  if (cardMulti.length > 1 && cardMulti.includes(id)) return several(c, cardMulti.length)
  return [
    ...(c.editor ? [{ key: 'edit', label: 'edit', quick: true, icon: icon(EditIcon), letter: 'e', onSelect: () => useCanvasView.setState({ labelSelected: id, labelEditing: id, cardSelected: null, cardMulti: [] }) }] : []),
    { key: 'copy', label: 'copy', quick: true, icon: icon(CopyIcon), onSelect: () => copyThese([], [l], []) },
    ...(c.editor
      ? [
          { key: 'dup', label: 'duplicate', quick: true, icon: icon(DuplicateIcon), letter: 'd', onSelect: () => setSelection(copyCards(c.wid, c.plane, [], [], by2(), [l])) },
          { key: 'del', label: 'delete', icon: icon(DeleteIcon), danger: true, onSelect: () => void deleteLabel(c.wid, l) },
        ]
      : []),
  ]
}

function linkItems(c: Ctx, id: string): PromptEntry[] {
  const e = c.edges.find((x) => x.id === id)
  if (!e || !c.editor) return []
  return [
    { key: 'label', label: e.label ? 'edit its label' : 'add a label', quick: true, icon: icon(EditIcon), letter: 'l', onSelect: () => useCanvasView.setState({ linkSelected: id, linkLabelling: true, cardSelected: null, labelSelected: null }) },
    ...(e.kind === 'for' ? [] : [{ key: 'rev', label: 'turn it round', quick: true, icon: icon(TurnRightIcon), letter: 'r', onSelect: () => void reverseEdge(c.wid, e) }]),
    { key: 'kind', heading: 'kind' },
    ...LINK_KINDS.map((g) => ({ key: `k-${g.kind}`, label: g.label, glyph: '━', tone: linkTone(g.kind), checked: e.kind === g.kind, onSelect: () => void updateEdge(c.wid, id, { kind: g.kind }) })),
    { key: 'del', label: 'delete', icon: icon(DeleteIcon), danger: true, onSelect: () => void deleteEdge(c.wid, id) },
  ]
}

// Right-clicked on the plane itself: add something right there (its top-left a step from the pointer, on the grid), or
// paste what was copied there.
function emptyItems(c: Ctx): PromptEntry[] {
  if (!c.editor) return []
  const [x, y] = c.at
  const others = c.cards
  const card = async (type: string) => {
    const id = await addCard(c.wid, c.plane, type, [x + 100, y + 50], others)
    useCanvasView.setState({ cardSelected: id, cardEditing: id, fresh: id, cardMulti: [] })
  }
  const text = async (what: 'heading' | 'paragraph' | 'sticky') => {
    const fields = what === 'heading' ? { size: 'heading' as const } : what === 'paragraph' ? { size: 'note' as const, w: PARA_W.initial } : { kind: 'sticky' as const, w: STICKY_W.initial, color: 'yellow' as const, ...c.me }
    const id = await addLabel(c.wid, { pieceId: c.plane, text: '', ...fields, x: snap(x), y: snap(y) })
    useCanvasView.setState({ labelSelected: id, labelEditing: id, fresh: id, cardSelected: null, cardMulti: [] })
  }
  const paste = clipboard.cards.length + clipboard.labels.length
  const pasteHere = () => {
    // The copies' top-left where the pointer is.
    const all = [...clipboard.cards, ...clipboard.labels]
    const [l, t] = [Math.min(...all.map((k) => k.x)), Math.min(...all.map((k) => k.y))]
    setSelection(pasteCopies(c.wid, c.plane, [snap(x - l), snap(y - t)]))
  }
  return [
    ...(paste ? [{ key: 'paste', label: `paste ${paste > 1 ? `${paste} things` : 'it'} here`, icon: icon(CopyIcon), letter: 'v', onSelect: pasteHere }] : []),
    // The same cards rather than copies (D-290), round the pointer.
    ...(clipboard.cards.length
      ? [{ key: 'same', label: `the same ${clipboard.cards.length > 1 ? `${clipboard.cards.length} cards` : 'card'} here`, icon: icon(LinkIcon), onSelect: () => pasteSame(c.wid, c.plane, { cards: c.all, places: c.places, edges: c.edges }, [x, y]) }]
      : []),
    // A card of each type, side by side (D-482); the head says it goes where you pressed.
    ...addableTypes().filter((t) => !t.abilities.holds).map((t) => ({ ...typeFace(t), key: t.id, onSelect: () => void card(t.id) })),
    // What holds cards, as in the `+` (D-531): its frame drawn, so not where you pressed.
    ...holderEntries(c.plane),
    { key: 'text', heading: 'text' },
    { key: 'heading', label: 'heading', icon: TEXT_ICON.heading, letter: 'h', onSelect: () => void text('heading') },
    { key: 'paragraph', label: 'paragraph', icon: TEXT_ICON.paragraph, letter: 'a', onSelect: () => void text('paragraph') },
    { key: 'sticky', label: 'sticky note', icon: TEXT_ICON.sticky, letter: 'n', tone: 'var(--accent-yellow)', onSelect: () => void text('sticky') },
    // One already on another plane (D-281), last under a rule as in the `+` (D-291): the menu turns into the list of
    // them, where it was.
    { key: 'rule', heading: '' },
    { key: 'existing', label: 'existing card…', icon: icon(LinkIcon), letter: 'e', sub: 'one already on another plane', onSelect: () => useCanvasView.setState({ bringing: { plane: c.plane, at: c.at, screen: c.screen } }) },
    // The types themselves, as in the `+` (D-499 step 3.1).
    { key: 'types', label: 'card types…', icon: createElement(TypeIcon, { name: 'star' }), sub: 'make one of your own', onSelect: () => useCanvasView.setState({ typesOpen: firstOwnType() ?? USES_PAGE }) },
    // The bundles to add, in Bundles beside the canvas (D-538 phase 2 step 4).
    { key: 'more', label: 'more types…', icon: icon(BundlesIcon), sub: 'bundles to add', onSelect: openBundles },
  ]
}

// A type as a menu shows it: a small card face in its colour under its bundle's name (D-482, D-530).
const typeFace = (t: CardTypeDef) => ({ label: typeWord(t.id), quick: true, face: true, group: bundleOf(t), icon: createElement(TypeIcon, { name: t.icon }), letter: t.letter || undefined, tone: t.tone })

// The types that hold cards (D-531), as the `+` and the plane's right-click offer them: each draws its frame on the
// plane, the cards wholly inside going in (DrawSection).
export const holderEntries = (plane: string): PromptEntry[] =>
  holderTypes().map((t) => ({
    ...typeFace(t),
    key: t.id === holderType().id ? 'package' : t.id,
    hint: 'draw',
    onSelect: () => useCanvasView.setState({ packing: { plane, type: t.id }, drawing: null }),
  }))

// The items for what's under the pointer in a focused plane; `comment` comes after them (D-193).
export function planeItems(on: 'card' | 'label' | 'link' | null, id: string | null, c: Ctx): PromptEntry[] {
  if (!on || !id) return emptyItems(c)
  return on === 'card' ? cardItems(c, id) : on === 'label' ? labelItems(c, id) : on === 'link' ? linkItems(c, id) : []
}

// What the plane needs from the canvas to build it.
export function planeCtx(wid: string, plane: string, editor: boolean, all: { cards: Card[]; labels: Label[]; edges: Edge[]; places: Place[]; pieces: Ctx['pieces'] }, me: Ctx['me'], at: [number, number], screen: [number, number] = [0, 0]): Ctx {
  const cards = cardsOn(all.cards, all.places, plane)
  const folds = foldsOf(cards, all.edges)
  return { wid, plane, editor, cards, labels: all.labels.filter((l) => l.pieceId === plane), edges: all.edges, places: all.places, pieces: all.pieces, me, at, screen, parts: (id) => folds.count.get(id) ?? 0, all: all.cards }
}
