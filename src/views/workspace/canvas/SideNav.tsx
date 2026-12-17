// The side nav (D-176, D-178): the canvas's tools down the middle of the left edge, top to bottom `+`, fit, find (with
// the guide's `?` under it), decks and days. Its own file so the onboarding's demo realm (src/demo/, D-315) mounts the
// same one the workspace does.
import type { WithId } from '../../../data/hooks'
import type { Piece, PieceKind } from '../../../data/model'
import { isBare } from '../../../data/pieces'
import type { MatrixSetup } from '../../../data/matrix'
import type { TableSetup } from '../../../data/table'
import { addCard } from '../../../data/cards'
import { cardsOn } from '../../../data/places'
import { addLabel, CANVAS, PARA_W, STICKY_H, STICKY_W, TITLE_W } from '../../../data/labels'
import { snap } from '../../../data/grid'
import { bringIntoView, canvasCenter, NEW_TYPE, planeMiddle, useCanvasView } from './viewStore'
import { Menu } from '../../../ui/patterns/Menu'
import { learn } from '../../../onboarding/learn'
import { GuideTool } from '../../../onboarding/GuideTool'
import { useMatrixUi } from '../matrix/Matrix'
import { MatrixWizard } from '../matrix/MatrixWizard'
import { TableWizard } from '../table/TableWizard'
import { KanbanWizard } from '../deck/KanbanWizard'
import { useKanbanUi } from '../deck/Kanban'
import { useTableUi } from '../table/Table'
import { shownPieces } from './shownBox'
import { useAuthor } from '../text/TextItems'
import { CARD_TONE } from '../../../ui/foundation/cardTone'
import { addableTypes, firstOwnType, typeDef, typesInOrder, typeWord } from '../../../model/cardTypes'
import { ownTypeDef } from '../../../model/ownTypes'
import { cardTypeWindow } from '../cardTypes/cardTypes.parts'
import { PartView } from '../../../ui/patterns/PartView'
import { TypeMark } from '../cards/TypeMark'
import { TypeIcon } from '../../../ui/primitives/TypeIcon'
import { usePlace } from '../places/placeStore'
import { DocsTools } from '../documents/DocsPlace'
import { newChannel } from '../threads/ThreadInbox'
import { Button } from '../../../ui/primitives/Button'
import { LinkIcon, PlusIcon } from '../../../ui/primitives/hudIcons'
import { PIECE_GLYPH, TEXT_GLYPH } from './glyphs'
import { MenuHead } from '../../../ui/patterns/MenuHead'
import { useWs } from './context'
import { nearClearIn } from '../../../model/pieceMoves'
import { makeNewPiece } from './useDraftWizard'
import { FitTool } from './FitTool'
import { FinderTool } from './FinderTool'

// `focused`: the piece in focus, if any; `editor`: whether you may make things (viewers make nothing, D-098).
// While a place is the page (D-412), the page's own actions stand here instead of the canvas's.
export function SideNav({ wid, focused, editor }: { wid: string; focused?: WithId<Piece>; editor: boolean }) {
  const page = usePlace((s) => (s.page ? s.open : null))
  if (page)
    return (
      <>
        {page === 'docs' && <DocsTools />}
        {page === 'talk' && (
          <Button icon size="md" label="New channel" title="a new channel in Talk" onClick={newChannel}>
            <PlusIcon />
          </Button>
        )}
        <FinderTool />
        <GuideTool />
      </>
    )
  return (
    <>
      {/* A matrix or a table in focus takes its rows and columns from its setup (D-204, D-209), not from `+`. */}
      {editor && !(focused && isBare(focused)) && <AddToCanvas wid={wid} plane={focused?.id ?? null} />}
      <FitTool plane={focused?.id ?? null} />
      <FinderTool />
      <GuideTool />
      <CardTypesDoor wid={wid} editor={editor} />
    </>
  )
}

// The card types window (D-499 step 3.1), opened by the `+`'s `card types…` and a card's `edit its type…`: the pack's
// six to read, the workspace's own to make, change and delete (owners and editors; a viewer reads them all).
function CardTypesDoor({ wid, editor }: { wid: string; editor: boolean }) {
  const open = useCanvasView((s) => s.typesOpen)
  const { cardTypes, cards, workspace } = useWs()
  if (!open) return null
  const docs = cardTypes ?? []
  const pick = (id: string) => useCanvasView.setState({ typesOpen: id })
  return (
    <PartView of={cardTypeWindow}>
      {(m) => (
        <m.CardTypeWindow
          pack={typesInOrder()}
          own={docs.map(ownTypeDef)}
          stored={docs}
          edit={
            editor
              ? {
                  // Its id is known once the write is made (a name's id may be taken, `-2`); the window goes to it then,
                  // and stays where it is when it was refused (said in the toast).
                  create: (name) => (void m.createType(wid, name).then((id) => id && useCanvasView.getState().typesOpen === NEW_TYPE && pick(id)), null),
                  change: (id, change) => void m.changeTypeDoc(wid, id, change),
                  remove: (id) => void m.removeType(wid, id),
                }
              : undefined
          }
          cards={cards}
          current={open}
          onPick={pick}
          onClose={() => useCanvasView.setState({ typesOpen: null })}
          workspaceName={workspace?.name}
        />
      )}
    </PartView>
  )
}

// Each card type's letter in the `+` prompt (D-222): `+` then `c` Enter makes a customer.

// The side nav's `+` (D-176): on the canvas a plane (D-180) at the middle of the screen, selected; in a focused plane a
// card (D-187), at the middle of its view, its title ready to type. In both, text (D-188): a heading, a paragraph or a
// sticky note in the middle, typed at once; a section drawn with the crosshair; the project title (on the canvas, one).
// Viewers make nothing (D-098).
function AddToCanvas({ wid, plane }: { wid: string; plane: string | null }) {
  // `cardTypes` read so the `+` redraws when one is made or deleted: its rows are addableTypes().
  const { pieces, cards, labels, places, cardTypes: _types } = useWs()
  const me = useAuthor()
  const hasTitle = labels.some((l) => l.kind === 'title')
  // The middle of the screen in the open space's px.
  const middle = (): [number, number] | null => (plane ? planeMiddle() : canvasCenter(wid))
  const addText = async (what: 'heading' | 'paragraph' | 'sticky' | 'title') => {
    const at = middle()
    if (!at) return
    const space = plane ?? CANVAS
    const fields =
      what === 'heading'
        ? { size: 'heading' as const, w: undefined, dx: 150, dy: 30 }
        : what === 'paragraph'
          ? { size: 'note' as const, w: PARA_W.initial, dx: PARA_W.initial / 2, dy: 40 }
          : what === 'sticky'
            ? { kind: 'sticky' as const, w: STICKY_W.initial, color: 'yellow' as const, ...me, dx: STICKY_W.initial / 2, dy: STICKY_H / 2 }
            : { kind: 'title' as const, w: TITLE_W.initial, dx: TITLE_W.initial / 2, dy: 80 }
    const { dx, dy, ...rest } = fields
    // Not on what's there already (the 2026-11-19 pass: a heading made over a sticky over a plane's edge): the nearest
    // clear spot round the middle, among the space's text (and on the canvas its pieces); the view goes there if it's
    // out of sight.
    const box = { x: snap(at[0] - dx), y: snap(at[1] - dy), w: 2 * dx, h: 2 * dy }
    const textHere = labels.filter((l) => l.pieceId === space).map((l) => ({ x: l.x, y: l.y, w: l.w ?? 2 * dx, h: l.kind === 'sticky' ? STICKY_H : 2 * dy }))
    const spot = nearClearIn(box, plane ? textHere : [...textHere, ...shownPieces(pieces, cards)])
    const id = await addLabel(wid, { pieceId: space, text: '', ...rest, x: snap(spot.x), y: snap(spot.y) })
    if (!plane) bringIntoView(wid, { ...box, ...spot })
    useCanvasView.setState({ labelSelected: id, labelEditing: id, fresh: id, cardSelected: null, selected: null })
  }
  const text = [
    { key: 'text', heading: 'text' },
    { key: 'heading', label: 'heading', icon: TEXT_GLYPH.heading, letter: 'h', onSelect: () => void addText('heading') },
    { key: 'paragraph', label: 'paragraph', icon: TEXT_GLYPH.paragraph, letter: 'a', onSelect: () => void addText('paragraph') },
    { key: 'sticky', label: 'sticky note', icon: TEXT_GLYPH.sticky, letter: 'n', tone: 'var(--accent-yellow)', onSelect: () => void addText('sticky') },
    { key: 'section', label: 'section', icon: TEXT_GLYPH.section, letter: 's', hint: 'draw', onSelect: () => useCanvasView.setState({ drawing: plane ?? CANVAS }) },
    // The project title goes on the canvas only, once (D-190).
    ...(hasTitle || plane ? [] : [{ key: 'title', label: 'project title', icon: TEXT_GLYPH.title, letter: 'i', onSelect: () => void addText('title') }]),
  ]
  const add = (kind: PieceKind, template?: { name: string; setup: () => MatrixSetup | TableSetup }) => makeNewPiece(wid, kind, shownPieces(pieces, cards), template?.setup(), template?.name)
  const bringHere = () => {
    const r = document.querySelector('[aria-label="Add to the plane"]')?.getBoundingClientRect()
    if (plane && r) useCanvasView.setState({ bringing: { plane, at: null, screen: [r.right + 8, r.top] } })
  }
  const addHere = async (type: string) => {
    const at = planeMiddle()
    if (!plane || !at) return
    const id = await addCard(wid, plane, type, at, cardsOn(cards, places, plane))
    useCanvasView.setState({ cardSelected: id, cardEditing: id, fresh: id })
  }
  return (
    <>
      <Menu
        icon
        hud
        right
        word={plane ? 'Add to the plane' : 'Add'}
        label={
          // Drawn, not a glyph: a font's `+` is small and sits off centre.
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
            <path d="M10 2v16M2 10h16" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        }
        ariaLabel={plane ? 'Add to the plane' : 'Add to the canvas'}
        prompt="add…"
        head={<MenuHead name={plane ? 'Add to this plane' : 'Add to the canvas'} meta="at the middle of the screen" />}
        data-learn="plus"
        panelLearn={{ 'data-learn': 'plus-menu' }}
        onOpen={() => learn('plus-open', { plane: !!plane })}
        items={
          plane
            ? [
                // What it's for: a card of each type, the workspace's own after the six's, each a small card in its
                // colour with its sign (D-499 step 3.1), then a package, side by side (D-482).
                ...addableTypes().map((t) => ({ key: t.id, label: typeWord(t.id), quick: true, icon: <TypeMark type={t.id} />, letter: t.letter || undefined, tone: t.tone, onSelect: () => void addHere(t.id) })),
                // A package (D-240): picked from the plane's cards, as a section is drawn.
                { key: 'package', label: 'package', quick: true, icon: <TypeMark type="package" />, letter: typeDef('package').letter, tone: CARD_TONE.package, onSelect: () => useCanvasView.setState({ packing: plane, drawing: null }) },
                ...text,
                // One already on another plane (D-281), last under a rule (D-291): the menu turns into the list of them,
                // opening where it did.
                { key: 'rule', heading: '' },
                { key: 'existing', label: 'existing card…', icon: <LinkIcon />, letter: 'e', sub: 'one already on another plane', onSelect: () => bringHere() },
                // The types themselves (D-499 step 3.1): the six to read, the workspace's own to make and change.
                { key: 'types', label: 'card types…', icon: <TypeIcon name="star" />, sub: 'make one of your own', onSelect: () => useCanvasView.setState({ typesOpen: firstOwnType() ?? 'customer' }) },
              ]
            : [
                { key: 'plane', label: 'plane', quick: true, icon: PIECE_GLYPH.plane, letter: 'p', onSelect: () => void add('plane') },
                // A matrix (D-204), made in its wizard (D-212); its setup changes all of it after.
                { key: 'matrix', label: 'matrix…', quick: true, icon: PIECE_GLYPH.matrix, letter: 'm', onSelect: () => useMatrixUi.setState({ wizard: true }) },
                // A table (D-209), made in its wizard (D-218), as a matrix is.
                { key: 'table', label: 'table…', quick: true, icon: PIECE_GLYPH.table, letter: 't', onSelect: () => useTableUi.setState({ wizard: true }) },
                // The documents list (D-232); a document on its own comes out of it (or a file dropped on the canvas).
                { key: 'documents', label: 'documents', quick: true, icon: PIECE_GLYPH.documents, letter: 'd', onSelect: () => void add('documents') },
                // A kanban (D-251): the team's tasks in columns, or cards by a field (D-268), made in its wizard.
                { key: 'kanban', label: 'deck…', quick: true, icon: PIECE_GLYPH.kanban, letter: 'k', onSelect: () => useKanbanUi.setState({ wizard: true }) },
                // A timeline (D-262): the kanbans' tasks on a row of days.
                { key: 'timeline', label: 'timeline', quick: true, icon: PIECE_GLYPH.timeline, letter: 'l', onSelect: () => void add('timeline') },
                ...text,
              ]
        }
      />
      {/* A new matrix's wizard (D-212), opened from the item above. */}
      <MatrixWizard />
      {/* A new table's wizard (D-218). */}
      <TableWizard />
      {/* A new kanban's wizard (D-268). */}
      <KanbanWizard />
    </>
  )
}
