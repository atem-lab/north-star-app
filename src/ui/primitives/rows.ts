// Whether the buttons drawn here are rows (ButtonGroup `rows`, D-496): Button and Menu's glyph trigger read it. Its own
// file, so Button doesn't bring ButtonGroup (and its CSS) into every page that has a button.
import { createContext } from 'react'

export const InRows = createContext(false)

// Whether the buttons drawn here are cells (the kit's `Cells`, D-503: a piece's spine): a glyph alone filling the
// column's width, a block of its ink when pointed at; Button and Menu's glyph trigger read it.
export const InCells = createContext(false)

// Whether a glyph drawn here says its word on a tag beside its column instead of the browser's own hover word (`useSay`:
// the folded spine); Button, Menu's glyph trigger and your square read it.
export const InSay = createContext(false)
