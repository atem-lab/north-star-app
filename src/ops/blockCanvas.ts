// `create_block_canvas` (D-502, the Catalyst demo's `/business-model`): a new plane laid out as a canvas of named
// blocks, each a section holding its cards, in bands of columns (a column may stack blocks), as Datentreiber's
// Business Model / Case Canvas lays its parts out. The model says what goes where by meaning (bands, columns, blocks);
// the spots are worked out here, on the plane's grid, so the canvas reads the same every time. One op: the plane,
// its sections and its cards are one undo step with whatever else the batch holds. Pure: no Firebase.
import { CARD } from '../model/cards'
import { GRID } from '../model/grid'
import { BLOCK_CARDS_MAX, BLOCKS_MAX, BAND_COLS_MAX } from '../model/limits'
import { BLOCKS_GRID } from '../model/world'
import { createCard } from './cards'
import { createPiece } from './pieces'
import { project } from './project'
import { createText } from './text'
import type { OpCtx, Plan, Write } from './types'
import { handleOf, refuse } from './util'

const OP = 'create_block_canvas'

export type BlockCard = { title: string; notes?: string; tags?: string[]; values?: Record<string, unknown> }
export type Block = { name: string; type: string; cards?: BlockCard[] }
export type BlockCanvasArgs = { name: string; canvas: string; bands: { columns: Block[][] }[]; handle?: string }

// The canvas's measures, in px from model/world.ts' grid steps (BLOCKS_GRID). A top band's column is one card wide; a
// band of fewer, wider columns (the foot: revenues, costs) fills the same width and wraps its cards in rows.
const PAD = BLOCKS_GRID.pad * GRID
const HEAD = BLOCKS_GRID.head * GRID
const GAP = BLOCKS_GRID.gap * GRID
const BETWEEN = BLOCKS_GRID.between * GRID
const MARGIN = BLOCKS_GRID.margin * GRID
const STEP = { w: CARD.w + GAP, h: CARD.h + GAP }

const blockH = (cards: number, perRow: number) => HEAD + PAD + Math.max(1, Math.ceil(Math.max(cards, 1) / perRow)) * STEP.h - GAP + PAD

export function createBlockCanvas(ctx: OpCtx, args: BlockCanvasArgs): Plan {
  const bands = Array.isArray(args.bands) ? args.bands.filter((b) => Array.isArray(b?.columns) && b.columns.length) : []
  if (!bands.length) refuse(OP, 'a block canvas needs bands of columns of blocks', 'give bands: [{ columns: [[block], [block, block]] }, { columns: [[block], [block]] }]')
  const blocks = bands.flatMap((b) => b.columns.flat())
  if (blocks.length > BLOCKS_MAX) refuse(OP, `at most ${BLOCKS_MAX} blocks`, 'put related parts together')
  for (const b of bands) if (b.columns.length > BAND_COLS_MAX) refuse(OP, `at most ${BAND_COLS_MAX} columns in a band`, 'start another band')
  for (const k of blocks) {
    if (!k || typeof k.name !== 'string' || !k.name.trim()) refuse(OP, 'every block needs a name', 'name it as the canvas does: Partners')
    if (typeof k.type !== 'string') refuse(OP, `block ${k.name} needs the card type its cards are`, 'a type id: one of the six, or a ct-… made earlier in the batch')
    if ((k.cards?.length ?? 0) > BLOCK_CARDS_MAX) refuse(OP, `block ${k.name} holds at most ${BLOCK_CARDS_MAX} cards`, 'keep the strongest statements')
  }

  // The widest band sets the canvas's width: a top band's column is one card wide.
  const colW = CARD.w + 2 * PAD
  const bandW = (b: { columns: Block[][] }) => b.columns.length * colW + (b.columns.length - 1) * BETWEEN
  const inner = Math.max(...bands.map((b) => (b.columns.length >= 3 ? bandW(b) : 0)), 3 * colW + 2 * BETWEEN)
  type Laid = { block: Block; x: number; y: number; w: number; h: number; perRow: number }
  const laid: Laid[] = []
  let y = MARGIN
  for (const band of bands) {
    const n = band.columns.length
    const w = Math.floor((inner - (n - 1) * BETWEEN) / n / GRID) * GRID
    const perRow = Math.max(1, Math.floor((w - 2 * PAD + GAP) / STEP.w))
    let bottom = y
    band.columns.forEach((col, i) => {
      const x = MARGIN + i * (w + BETWEEN)
      let cy = y
      for (const block of col) {
        const h = blockH(block.cards?.length ?? 0, perRow)
        laid.push({ block, x, y: cy, w, h, perRow })
        cy += h + BETWEEN
      }
      bottom = Math.max(bottom, cy - BETWEEN)
    })
    // A band's columns end level: the last block of each grows to the band's foot.
    for (const l of laid.filter((l) => l.y >= y && l.y < bottom)) {
      const last = !laid.some((o) => o !== l && o.x === l.x && o.y > l.y && o.y < bottom)
      if (last) l.h = bottom - l.y
    }
    y = bottom + BETWEEN
  }
  const size = { w: inner + 2 * MARGIN, h: y - BETWEEN + MARGIN }

  // The plane, then its sections and cards on it (each built on the workspace with what came before it).
  const plans: Plan[] = []
  const h = handleOf(args)
  const piece = createPiece(ctx, { kind: 'plane', name: args.name, canvas: args.canvas, size })
  plans.push(piece)
  const plane = piece.ids[handleOf({})]
  let here: OpCtx = { ...ctx, ws: project(ctx.ws, plans) }
  const ids: Record<string, string> = { [h]: plane }
  laid.forEach((l, bi) => {
    const sec = createText(here, { kind: 'section', plane, text: l.block.name, size: 'minor', where: { x: l.x, y: l.y }, w: l.w, h: l.h, handle: `$s${bi}` })
    plans.push(sec)
    ids[`${h}.block${bi + 1}`] = sec.ids[`$s${bi}`]
    here = { ...ctx, ws: project(ctx.ws, plans) }
    ;(l.block.cards ?? []).forEach((c, ci) => {
      const at = { x: l.x + PAD + (ci % l.perRow) * STEP.w, y: l.y + HEAD + PAD + Math.floor(ci / l.perRow) * STEP.h }
      const card = createCard(here, {
        type: l.block.type as never,
        plane,
        title: String(c?.title ?? ''),
        fields: { ...(c?.notes ? { notes: c.notes } : {}), ...(Array.isArray(c?.tags) && c.tags.length ? { tags: c.tags } : {}) },
        ...(c?.values && typeof c.values === 'object' ? { values: c.values } : {}),
        where: at,
        handle: `$c${bi}_${ci}`,
      })
      plans.push(card)
      ids[`${h}.block${bi + 1}.card${ci + 1}`] = card.ids[`$c${bi}_${ci}`]
    })
    here = { ...ctx, ws: project(ctx.ws, plans) }
  })
  const writes: Write[] = plans.flatMap((p) => p.writes)
  return { op: OP, label: `lay out ${args.name}`, writes, ids, meta: { kind: 'plane' } }
}
