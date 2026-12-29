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
import { bringIntoView, canvasCenter, planeMiddle, useCanvasView, USES_PAGE } from './viewStore'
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
import { bundleOf } from '../../../model/packs'
import { addableTypes, firstOwnType, typeWord } from '../../../model/cardTypes'
import { holderEntries } from './planeMenu'
import { TypeIcon } from '../../../ui/icons/types'
import { usePlace, type Place } from '../places/placeStore'
import { DocsTools } from '../documents/DocMakers'
import { TasksTools } from '../deck/TasksPlace'
import { TalkTools } from '../threads/ThreadInbox'
import { BundlesIcon, LinkIcon, MicIcon, PlusIcon, UploadIcon, WriteIcon } from '../../../ui/icons/icons'
import { openBundles } from '../bundles/bundlesAt'
import { KIND_ICON, TEXT_ICON } from '../../../ui/icons/kinds'
import { PIECE_TONE } from '../../../ui/foundation/pieceTone'
import { record } from '../documents/recording'
import { askWeb, pickFiles } from '../documents/MediaAdd'
import { newDocument } from '../../../data/documents'
import { placeShared } from '../../../data/pieces'
import { useDocUi } from '../documents/Documents'
import { MenuHead } from '../../../ui/patterns/MenuHead'
import { useWs } from './context'
import { nearClearIn } from '../../../model/pieceMoves'
import { makeNewPiece } from './useDraftWizard'
import { FitTool } from './FitTool'
import { FinderTool } from './FinderTool'
import { usePhone } from '../../../ui/foundation/phone'

// `focused`: the piece in focus, if any; `editor`: whether you may make things (viewers make nothing, D-098).
// While a place is the page (D-412), or the whole screen of a phone, its own actions stand here instead of the canvas's.
export function SideNav({ wid, focused, editor }: { wid: string; focused?: WithId<Piece>; editor: boolean }) {
  const phone = usePhone()
  const page = usePlace((s) => (s.page || phone ? s.open : null))
  if (page)
    return (
      <>
        <PlaceTools place={page} editor={editor} />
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
    </>
  )
}

// What you do in Talk, Tasks or Docs: in the spine's middle in place of the canvas's while it is the page (above), under
// them while it's open beside the canvas (Spine's `beside`, D-524).
export function PlaceTools({ place, editor }: { place: Place; editor: boolean }) {
  const some = useWs().threads.length > 0
  // Bundles has none of its own: what it does is on its page (D-538).
  return place === 'docs' ? <DocsTools /> : place === 'tasks' ? <TasksTools editor={editor} /> : place === 'bundles' ? null : <TalkTools some={some} />
}

// Each card type's letter in the `+` prompt (D-222): `+` then `c` Enter makes a customer.

// The side nav's `+` (D-176): on the canvas a plane (D-180) at the middle of the screen, selected; in a focused plane a
// card (D-187), at the middle of its view, its title ready to type. In both, text (D-188): a heading, a paragraph or a
// sticky note in the middle, typed at once; a section drawn with the crosshair; the project title (on the canvas, one).
// Viewers make nothing (D-098).
function AddToCanvas({ wid, plane }: { wid: string; plane: string | null }) {
  // `cardTypes` read so the `+` redraws when one is made or deleted: its rows are addableTypes().
  const { pieces, cards, listRows, labels, places, cardTypes: _types } = useWs()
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
    const spot = nearClearIn(box, plane ? textHere : [...textHere, ...shownPieces(pieces, cards, listRows)])
    const id = await addLabel(wid, { pieceId: space, text: '', ...rest, x: snap(spot.x), y: snap(spot.y) })
    if (!plane) bringIntoView(wid, { ...box, ...spot })
    useCanvasView.setState({ labelSelected: id, labelEditing: id, fresh: id, cardSelected: null, selected: null })
  }
  const text = [
    { key: 'text', heading: 'text' },
    { key: 'heading', label: 'heading', icon: TEXT_ICON.heading, letter: 'h', onSelect: () => void addText('heading') },
    { key: 'paragraph', label: 'paragraph', icon: TEXT_ICON.paragraph, letter: 'a', onSelect: () => void addText('paragraph') },
    { key: 'sticky', label: 'sticky note', icon: TEXT_ICON.sticky, letter: 'n', tone: 'var(--accent-yellow)', onSelect: () => void addText('sticky') },
    { key: 'section', label: 'section', icon: TEXT_ICON.section, letter: 's', hint: 'draw', onSelect: () => useCanvasView.setState({ drawing: plane ?? CANVAS }) },
    // The project title goes on the canvas only, once (D-190).
    ...(hasTitle || plane ? [] : [{ key: 'title', label: 'project title', icon: TEXT_ICON.title, letter: 'i', onSelect: () => void addText('title') }]),
  ]
  const add = (kind: PieceKind, template?: { name: string; setup: () => MatrixSetup | TableSetup }) => makeNewPiece(wid, kind, shownPieces(pieces, cards, listRows), template?.setup(), template?.name)
  const bringHere = () => {
    const r = document.querySelector('[aria-label="Add to the plane"]')?.getBoundingClientRect()
    if (plane && r) useCanvasView.setState({ bringing: { plane, at: null, screen: [r.right + 8, r.top] } })
  }
  const phone = usePhone()
  // A page written here (D-529): shared on the canvas at the screen's middle, then open to be written.
  const writePage = async () => {
    if (!me.uid) return
    const id = await newDocument(wid, { uid: me.uid, name: me.author })
    await placeShared(wid, [id], canvasCenter(wid), pieces.map((p) => ({ x: p.x, y: p.y, w: p.w, h: p.h })))
    useDocUi.setState({ reading: id, editing: true })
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
        // On a phone the `+` is on the bar at the foot (D-511): its menu opens up, over it.
        right={!phone}
        up={phone}
        alignEnd={phone}
        word={plane ? 'Add to the plane' : 'Add'}
        label={<PlusIcon />}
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
                ...addableTypes().filter((t) => !t.abilities.holds).map((t) => ({ key: t.id, label: typeWord(t.id), quick: true, face: true, group: bundleOf(t), icon: <TypeIcon name={t.icon} />, letter: t.letter || undefined, tone: t.tone, onSelect: () => void addHere(t.id) })),
                // What holds cards (D-531): its frame drawn on the plane, as a section is.
                ...holderEntries(plane),
                ...text,
                // One already on another plane (D-281), last under a rule (D-291): the menu turns into the list of them,
                // opening where it did.
                { key: 'rule', heading: '' },
                { key: 'existing', label: 'existing card…', icon: <LinkIcon />, letter: 'e', sub: 'one already on another plane', onSelect: () => bringHere() },
                // The types themselves (D-499 step 3.1): the six to read, the workspace's own to make and change.
                { key: 'types', label: 'card types…', icon: <TypeIcon name="star" />, sub: 'make one of your own', onSelect: () => useCanvasView.setState({ typesOpen: firstOwnType() ?? USES_PAGE }) },
                // The bundles to add, in Bundles beside the canvas (D-538 phase 2 step 4).
                { key: 'more', label: 'more types…', icon: <BundlesIcon />, sub: 'bundles to add', onSelect: openBundles },
              ]
            : [
                { key: 'plane', label: 'plane', quick: true, icon: KIND_ICON.plane, letter: 'p', onSelect: () => void add('plane') },
                // A matrix (D-204), made in its wizard (D-212); its setup changes all of it after.
                { key: 'matrix', label: 'matrix…', quick: true, icon: KIND_ICON.matrix, letter: 'm', onSelect: () => useMatrixUi.setState({ wizard: true }) },
                // A table (D-209), made in its wizard (D-218), as a matrix is.
                { key: 'table', label: 'table…', quick: true, icon: KIND_ICON.table, letter: 't', onSelect: () => useTableUi.setState({ wizard: true }) },
                // The documents list (D-232); a document on its own comes out of it (or a file dropped on the canvas).
                { key: 'documents', label: 'documents', quick: true, icon: KIND_ICON.documents, letter: 'd', onSelect: () => void add('documents') },
                // A kanban (D-251): the team's tasks in columns, or cards by a field (D-268), made in its wizard.
                { key: 'kanban', label: 'deck…', quick: true, icon: KIND_ICON.kanban, letter: 'k', onSelect: () => useKanbanUi.setState({ wizard: true }) },
                // A timeline (D-262): the kanbans' tasks on a row of days.
                { key: 'timeline', label: 'timeline', quick: true, icon: KIND_ICON.timeline, letter: 'l', onSelect: () => void add('timeline') },
                // Media by where it comes from (D-529, W4): the computer's own file window, an address box that says
                // what it is, a recording (D-519, on the canvas once it's stopped), a page written here. Pasting and
                // dropping on the canvas stay the quicker way.
                { key: 'media', heading: 'media' },
                { key: 'computer', label: 'from your computer…', sub: 'pictures, PDFs, recordings, notes', icon: <UploadIcon />, letter: 'f', tone: PIECE_TONE.media, onSelect: pickFiles },
                { key: 'web', label: 'from the web…', sub: 'a site, a video, a tool', icon: <LinkIcon />, letter: 'w', tone: PIECE_TONE.media, onSelect: askWeb },
                { key: 'record', label: 'record', icon: <MicIcon />, letter: 'r', tone: PIECE_TONE.media, onSelect: () => me.uid && record(wid, { uid: me.uid, name: me.author }, { to: 'canvas' }) },
                { key: 'page', label: 'write a page', icon: <WriteIcon />, letter: 'g', tone: PIECE_TONE.media, onSelect: () => void writePage() },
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
