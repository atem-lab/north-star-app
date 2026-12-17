// Each card type's colour (D-007, D-045; D-326): one map, pointing at tokens.css' `--type-*` (which point at the
// accents, so the light theme's shades follow). Every place that colours a card by its type reads it here: the card's
// edge and label, its panel, the `+` menu, the filters, a task's sheet, the timeline.
// Read from each type's definition (D-499).
import { typeMap } from '../../model/cardTypes'

export const CARD_TONE = typeMap((t) => t.tone)
