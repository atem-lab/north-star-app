// Each piece kind's colour (D-263; D-394; D-498: its own `--kind-*` set, no longer the links'): one map beside CARD_TONE, pointing at tokens. Every place that colours a
// piece by its kind reads it here: its band and tab on the canvas, its marks, its shape in a workspace's picture.
import type { PieceKind } from '../../data/model'

export const PIECE_TONE: Record<PieceKind, string> = {
  plane: 'var(--kind-plane)',
  matrix: 'var(--kind-matrix)',
  table: 'var(--kind-table)',
  kanban: 'var(--kind-deck)',
  documents: 'var(--kind-docs)',
  // One thing out of Docs or from outside (D-515): gold.
  media: 'var(--kind-media)',
  timeline: 'var(--kind-timeline)',
}
