import { useState, type CSSProperties } from 'react'
import { example } from '../../../gallery/example'
import { Marks } from '../../../ui/primitives/Marks'
import { BinIcon, CheckIcon, CopyIcon, EditIcon, GrowIcon, LinkIcon, MoveIcon, PlusIcon, ShrinkIcon, SpeechIcon, TargetIcon } from '../../../ui/primitives/hudIcons'
import { PIECE_TONE } from '../../../ui/foundation/pieceTone'
import { PIECE_FLAG } from '../../../ui/foundation/feel'
import type { PieceKind } from '../../../data/model'
import { PieceSpine, type SpineTool } from './PieceSpine'

const said = (w: string) => () => console.info(`[spine] ${w}`)

// A piece's tools as the canvas will give them (step 3 takes them from PlaneConsole): most used first.
const tools = (linked: boolean, onEdit = said('edit')): SpineTool[] => [
  { key: 'focus', label: 'focus', icon: <TargetIcon />, onPress: said('focus') },
  { key: 'edit', label: 'edit', icon: <EditIcon />, onPress: onEdit },
  { key: 'link', label: linked ? 'unlink from 01 Lunch' : 'link to a plane', icon: <LinkIcon />, on: linked, onPress: said('link') },
  { key: 'frame', label: 'unframe', icon: <GrowIcon />, onPress: said('unframe') },
  { key: 'comment', label: 'comment', icon: <SpeechIcon />, onPress: said('comment') },
  { key: 'where', label: 'also on 2 canvases', icon: <CopyIcon />, onPress: said('where') },
]
const editTools = (onDone = said('done')): SpineTool[] => [
  { key: 'done', label: 'done', icon: <CheckIcon />, tone: 'primary', onPress: onDone },
  { key: 'frame', label: 'unframe', icon: <ShrinkIcon />, onPress: said('unframe') },
  { key: 'move', label: 'move to…', icon: <MoveIcon />, onPress: said('move to') },
  { key: 'also', label: 'also on…', icon: <PlusIcon />, onPress: said('also on') },
  { key: 'delete', label: 'delete', icon: <BinIcon />, tone: 'danger', onPress: said('delete') },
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
        link={linked ? { label: '01', tone: PIECE_TONE.plane } : undefined}
        tools={editing ? editTools(() => setEditing(false)) : tools(!!linked, () => setEditing(true))}
        onRename={setTyped}
        onDone={() => setEditing(false)}
        nameMax={80}
      />
      {editing && <Marks tier="l" tone={PIECE_TONE[kind]} live={false} handles={['n', 'ne', 'e', 'se', 's']} inside />}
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
  note: 'a piece’s spine (D-500, docs/specs/piece-spine.md): its kind, its name up it, its tools while pointed at, `⋯` for what doesn’t fit, edit black (E3), a flag when small; on its own here, not on the canvas until step 3. Point at a piece to open it; its edit tool and done work',
  states: {
    'at rest': two({ kind: 'plane', name: '01 Lunch' }, { kind: 'matrix', name: 'Rivals × features', w: 440, h: 300 }),
    'pointed at': two({ open: true }, { kind: 'table', name: 'Features', w: 440, h: 300, open: true }),
    'a short piece: the name first, the rest in ⋯': two({ kind: 'timeline', name: 'Roadmap', w: 560, h: 170, open: true }, { kind: 'matrix', name: 'Rivals × features by region', w: 440, h: 220, open: true }),
    'linked to a plane (L0)': two({ kind: 'matrix', name: 'Rivals × features', w: 440, h: 300, linked: true }, { kind: 'matrix', name: 'Rivals × features', w: 440, h: 300, linked: true, open: true }),
    'edit (E3)': two({ kind: 'matrix', name: 'Rivals × features', w: 440, h: 300, editing: true }, { kind: 'timeline', name: 'Roadmap', w: 560, h: 170, editing: true }),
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
