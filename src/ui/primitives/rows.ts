// Whether the buttons drawn here are rows (ButtonGroup `rows`, D-496): Button and Menu's glyph trigger read it. Its own
// file, so Button doesn't bring ButtonGroup (and its CSS) into every page that has a button.
import { createContext } from 'react'

export const InRows = createContext(false)
