import { useState, type CSSProperties } from 'react'
import { example } from '../../../gallery/example'
import { Marks } from '../../../ui/primitives/Marks'
import { PieceAlsoIcon, PieceCommentIcon, PieceDeleteIcon, PieceDoneIcon, PieceEditIcon, PieceFocusIcon, PieceFrameIcon, PieceLinkIcon, PieceMoveIcon, PieceUnframeIcon, PieceUnlinkIcon, PieceWhereIcon } from '../../../ui/primitives/hudIcons'
import { PIECE_TONE } from '../../../ui/foundation/pieceTone'
import { PIECE_FLAG } from '../../../ui/foundation/feel'
import type { PieceKind } from '../../../data/model'
import type { PromptEntry } from '../../../ui/foundation/promptModel'
import { PIECE_GLYPH } from './glyphs'
import { PieceSpine, type SpineTool } from './PieceSpine'

const said = (w: string) => () => console.info(`[spine] ${w}`)

// The planes a lens may stick to, nearest first, as the canvas gives them (D-503): ten, so the list finds by typing.
const PLANES = ['01 Lunch', '02 Grocers', '03 Cafés', '04 Rivals', '05 Pricing', '06 Pilots', '07 Shops', '08 Bakers', '09 Markets', '10 Kiosks']
const planeItems = (linked: boolean): PromptEntry[] =>
  PLANES.map((n, i) => ({ key: `p${i}`, label: n, icon: PIECE_GLYPH.plane, tone: PIECE_TONE.plane, current: linked && i === 0, onSelect: said(`link to ${n}`) }))

// A piece's tools as the canvas gives them (CanvasView's restTools): most used first; a lens's `link to…` a list, its
// `unlink` while it's on a plane.
const tools = (linked: boolean, onEdit = said('edit'), lens = true): SpineTool[] => [
  { key: 'focus', label: 'focus', icon: <PieceFocusIcon />, onPress: said('focus') },
  { key: 'edit', label: 'edit', icon: <PieceEditIcon />, onPress: onEdit },
  ...(lens ? [{ key: 'link', label: 'link to…', icon: <PieceLinkIcon />, items: planeItems(linked) }] : []),
  ...(lens && linked ? [{ key: 'unlink', label: 'unlink', icon: <PieceUnlinkIcon />, onPress: said('unlink') }] : []),
  { key: 'frame', label: 'unframe', icon: <PieceUnframeIcon />, onPress: said('unframe') },
  { key: 'comment', label: '2 conversations inside', word: 'comments', icon: <PieceCommentIcon />, badge: 2, onPress: said('comments') },
  { key: 'where', label: 'on 2 canvases: where', word: 'where', icon: <PieceWhereIcon />, badge: 2, onPress: said('where') },
]
const editTools = (onDone = said('done')): SpineTool[] => [
  { key: 'done', label: 'done', icon: <PieceDoneIcon />, onPress: onDone },
  { key: 'frame', label: 'frame', icon: <PieceFrameIcon />, onPress: said('frame') },
  { key: 'move', label: 'move to…', icon: <PieceMoveIcon />, onPress: said('move to') },
  { key: 'also', label: 'also on…', icon: <PieceAlsoIcon />, onPress: said('also on') },
  { key: 'delete', label: 'delete', icon: <PieceDeleteIcon />, tone: 'danger', onPress: said('delete') },
]

type Spec = { kind?: PieceKind; name?: string; w?: number; h?: number; open?: boolean; editing?: boolean; linked?: boolean }

// The piece round it, drawn here as the canvas draws a framed one: graphite, its contents right of the spine; in edit,
// a line in its colour inside its edge and its handles inside too (nothing outside, D-500).
function Piece({ kind = 'plane', name = '01 Lunch', w = 520, h = 320, open, editing: startEditing, linked }: Spec) {
  const [hover, setHover] = useState(false)
  const [editing, setEditing] = useState(!!startEditing)
  const [typed, setTyped] = useState(name)
  return (
    <div
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      style={{ position: 'relative', overflow: 'hidden', width: w, height: h, background: 'var(--piece)', border: '1px solid var(--piece-edge)', boxShadow: editing ? `inset 0 0 0 var(--line-w) ${PIECE_TONE[kind]}` : undefined } as CSSProperties}
    >
      <div style={{ position: 'absolute', inset: 0, left: w < PIECE_FLAG.w || h < PIECE_FLAG.h ? 'var(--piece-spine-thin)' : 'var(--piece-spine)', display: 'grid', gap: 'var(--space-2)', alignContent: 'start', padding: 'var(--space-4)' }}>
        {['Small grocers', 'Paper ledgers lose stock', 'Count stock by photo'].map((t) => (
          <div key={t} style={{ padding: 'var(--space-2) var(--space-3)', background: 'var(--piece-card)', color: 'var(--fg)', fontSize: 'var(--text-xs)' }}>
            {t}
          </div>
        ))}
      </div>
      <PieceSpine
        kind={kind}
        name={typed}
        width={w}
        height={h}
        open={open || hover}
        editing={editing}
        tools={editing ? editTools(() => setEditing(false)) : tools(!!linked, () => setEditing(true), kind !== 'plane')}
        onRename={setTyped}
        onDone={() => setEditing(false)}
        nameMax={80}
      />
      {editing && <Marks bare tier="l" tone={PIECE_TONE[kind]} live={false} handles={['n', 'ne', 'e', 'se', 's']} inside />}
    </div>
  )
}

const two = (a: Spec, b: Spec) => () => (
  <div style={{ display: 'flex', gap: 'var(--space-12)', alignItems: 'flex-start', flexWrap: 'wrap' }}>
    <Piece {...a} />
    <Piece {...b} />
  </div>
)

export default example({
  name: 'PieceSpine',
  place: 'canvas/pieces',
  file: 'src/views/workspace/canvas/PieceSpine.tsx',
  note: 'a piece’s spine (D-500, docs/specs/piece-spine.md): its kind, its name up it, its tools while pointed at (a tool pointed at a block of its ink, D-503), `⋯` for what doesn’t fit, edit black (E3), a flag when small; its plane is said by the seam on the canvas (D-503), not here. Point at a piece to open it; its edit tool and done work',
  states: {
    'at rest': two({ kind: 'plane', name: '01 Lunch' }, { kind: 'matrix', name: 'Rivals × features', w: 440, h: 300 }),
    'pointed at': two({ open: true }, { kind: 'table', name: 'Features', w: 440, h: 300, open: true }),
    'media, in gold (D-515)': two({ kind: 'media', name: 'Markthalle Neun', w: 420, h: 440 }, { kind: 'media', name: 'Interviews: Kreuzberg offices', w: 440, h: 300, open: true }),
    'a short piece: the name first, the rest in ⋯': two({ kind: 'timeline', name: 'Roadmap', w: 560, h: 170, open: true }, { kind: 'matrix', name: 'Rivals × features by region', w: 440, h: 220, open: true }),
    'linked to a plane: link to… and unlink': two({ kind: 'matrix', name: 'Rivals × features', w: 440, h: 300, linked: true }, { kind: 'matrix', name: 'Rivals × features', w: 440, h: 520, linked: true, open: true }),
    'a tool pointed at: its word beside the spine': {
      render: two({ kind: 'table', name: 'Features', w: 440, h: 300, open: true }, { kind: 'plane', name: '01 Lunch', w: 440, h: 300, open: true }),
      hover: '[data-cell][data-say="edit"]',
      setup: async ({ root, wait }) => {
        await wait(100)
        // The tag follows the pointer; held hovered here, so said by a pointer over the first piece's edit.
        root.querySelector('[data-cell][data-say="edit"]')?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))
      },
    },
    '⋯ open: its tools as squares': {
      render: two({ kind: 'timeline', name: 'Roadmap', w: 560, h: 170, open: true }, { kind: 'matrix', name: 'Rivals × features', w: 440, h: 220, open: true, linked: true }),
      setup: ({ click }) => click('[aria-label="more"]'),
    },
    'link to…: the planes nearest first, found by typing': {
      render: two({ kind: 'matrix', name: 'Rivals × features', w: 440, h: 520, open: true, linked: true }, { kind: 'table', name: 'Features', w: 440, h: 520 }),
      setup: async ({ click, type, wait }) => {
        click('[data-cell][data-say="link to…"]')
        await wait(200)
        type('0')
      },
    },
    'edit (E3)': two({ kind: 'matrix', name: 'Rivals × features', w: 440, h: 300, editing: true }, { kind: 'timeline', name: 'Roadmap', w: 560, h: 170, editing: true }),
    // D-505: in edit every tool acts as at rest: none filled before it's pointed at, its word beside it; deleting red.
    'edit: done pointed at, its word beside it': {
      render: two({ kind: 'matrix', name: 'Rivals × features', w: 440, h: 300, editing: true }, { kind: 'plane', name: '01 Lunch', w: 440, h: 300, editing: true }),
      hover: '[data-cell][data-say="done"]',
      setup: async ({ root, wait }) => {
        await wait(100)
        root.querySelector('[data-cell][data-say="done"]')?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))
      },
    },
    'edit: delete pointed at, red': {
      render: two({ kind: 'matrix', name: 'Rivals × features', w: 440, h: 300, editing: true }, { kind: 'plane', name: '01 Lunch', w: 440, h: 300, editing: true }),
      hover: '[data-cell][data-say="delete"]',
      setup: async ({ root, wait }) => {
        await wait(100)
        root.querySelector('[data-cell][data-say="delete"]')?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))
      },
    },
    'small: the flag': two({ kind: 'plane', name: '01 Lunch', w: 220, h: 140 }, { kind: 'timeline', name: 'Roadmap', w: 200, h: 70, linked: true }),
    'tiny: the flag alone': two({ kind: 'matrix', name: 'Rivals × features', w: 120, h: 80 }, { kind: 'documents', name: 'Research', w: 90, h: 60 }),
    'every kind': () => (
      <div style={{ display: 'flex', gap: 'var(--space-6)', flexWrap: 'wrap' }}>
        {(['plane', 'matrix', 'table', 'kanban', 'timeline', 'documents', 'document'] as PieceKind[]).map((k) => (
          <Piece key={k} kind={k} name={k === 'plane' ? '01 Lunch' : k} w={260} h={200} />
        ))}
      </div>
    ),
  },
})
