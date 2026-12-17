// Each thing's glyph, the same wherever it's listed: the side nav's `+`, go to and the finder (D-196, D-222, D-236).
import type { ReactNode } from 'react'
import type { PieceKind } from '../../../data/model'

// A piece's own small picture (D-365), drawn since the font's `▦ ▥ ▤` read as one when small: 1em square.
function Drawn({ children }: { children: ReactNode }) {
  return (
    <svg width="1em" height="1em" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" style={{ verticalAlign: '-0.125em' }} aria-hidden>
      {children}
    </svg>
  )
}

// A piece's kind (D-503, picked from `.demo/piece-polish/`, set A "Çizgi"): one 20 grid, one 1.6 stroke, square ends and
// corners, outlines only, so every kind reads as one family at the spine's 18 px and a menu row's 1em. The spine's tools
// are drawn alike (hudIcons.tsx' piece tools).
function Kind({ children }: { children: ReactNode }) {
  return (
    <svg width="1em" height="1em" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" style={{ verticalAlign: '-0.15em' }} aria-hidden>
      {children}
    </svg>
  )
}

export const PIECE_GLYPH: Record<PieceKind, ReactNode> = {
  // Two cards and the link between them.
  plane: (
    <Kind>
      <path d="M2.5 3h8v5.5h-8z M9.5 11.5h8V17h-8z M6.5 8.5v5.75h3" />
    </Kind>
  ),
  // A grid.
  matrix: (
    <Kind>
      <path d="M2.5 2.5h15v15h-15z M7.5 2.5v15 M12.5 2.5v15 M2.5 7.5h15 M2.5 12.5h15" />
    </Kind>
  ),
  // A head, rows and a first column.
  table: (
    <Kind>
      <path d="M2.5 3.5h15v13h-15z M2.5 7.5h15 M2.5 12h15 M8 7.5v9" />
    </Kind>
  ),
  // Pages, one behind the other.
  documents: (
    <Kind>
      <path d="M6.5 2.5h7l3.5 3.5V15 M3 5.5h7.5L14 9v8.5H3z M10.5 5.5V9H14" />
    </Kind>
  ),
  // A page with its corner folded and two lines.
  document: (
    <Kind>
      <path d="M4 2.5h8l4 4v11H4z M12 2.5v4h4 M7 10.5h6 M7 14h4" />
    </Kind>
  ),
  // A kanban (D-251): columns of cards.
  kanban: (
    <Kind>
      <path d="M2.5 2.5h4v3.5h-4z M2.5 8.5h4V12h-4z M8 2.5h4v3.5H8z M8 8.5h4V12H8z M8 14.5h4V18H8z M13.5 2.5h4v3.5h-4z" />
    </Kind>
  ),
  // A timeline (D-262): tasks along the days from a line.
  timeline: (
    <Kind>
      <path d="M2.5 2v16 M5.5 3.5h7v3h-7z M9 8.5h8.5v3H9z M6 13.5h5v3H6z" />
    </Kind>
  ),
}
// Text's kinds (D-188), drawn as the pieces are (D-482: no font's box glyphs in a menu).
export const TEXT_GLYPH: Record<'heading' | 'paragraph' | 'sticky' | 'section' | 'title', ReactNode> = {
  // A capital T.
  heading: (
    <Drawn>
      <path d="M3 3.5h12 M9 3.5v11" />
    </Drawn>
  ),
  // Lines of text, the last short.
  paragraph: (
    <Drawn>
      <path d="M2.5 4h13 M2.5 7.5h13 M2.5 11h13 M2.5 14.5h7" />
    </Drawn>
  ),
  // A note with its corner folded.
  sticky: (
    <Drawn>
      <path d="M2.5 2.5h13v8.5l-4.5 4.5H2.5z M15.5 11H11v4.5" />
    </Drawn>
  ),
  // A frame drawn round things: dashed.
  section: (
    <Drawn>
      <path d="M2 2h14v14H2z" strokeDasharray="2.4 2.2" />
    </Drawn>
  ),
  // The north star.
  title: (
    <Drawn>
      <path d="M9 1.5 10.6 7.4 16.5 9l-5.9 1.6L9 16.5l-1.6-5.9L1.5 9l5.9-1.6z" />
    </Drawn>
  ),
}

// A card of a type (the `+`'s and the right-click's makers): a filled block, coloured by the row's tone.
export const CARD_GLYPH = (
  <Drawn>
    <path d="M2 4h14v10H2z" fill="currentColor" fillOpacity="0.35" />
    <path d="M2 4h3v10H2z" fill="currentColor" stroke="none" />
  </Drawn>
)
// A package (D-240): cards bound in a frame.
export const PACKAGE_GLYPH = (
  <Drawn>
    <path d="M1.5 3.5h15v11h-15z M4 6.5h4.5v5H4z M9.5 6.5H14v5H9.5z" />
  </Drawn>
)
