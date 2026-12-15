// Each thing's glyph, the same wherever it's listed: the side nav's `+`, go to and the finder (D-196, D-222, D-236).
import type { ReactNode } from 'react'
import type { PieceKind } from '../../../data/model'

// No font has a page that reads as one (🗎 is missing, ⎘ too small, ▯ an empty box), so documents are drawn, like the
// side nav's `+`: a page with a folded corner and lines of text; the list, the same page with another one behind it.
// 1em square in the text's colour, a hairline like the font's box glyphs.
function Page({ behind }: { behind?: boolean }) {
  return (
    <svg width="1em" height="1em" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" style={{ verticalAlign: '-0.175em' }}>
      {behind ? (
        <>
          <path d="M2 12V1h7" />
          <path d="M4.5 3.5h6l3 3V15h-9z M10.5 3.5v3h3 M6.5 9.5h5 M6.5 12h3.5" />
        </>
      ) : (
        <path d="M3 1.5h6.5l3.5 3.5v9.5H3z M9.5 1.5V5H13 M5.5 8h5 M5.5 10.5h5 M5.5 13h3" />
      )}
    </svg>
  )
}

// A piece's own small picture (D-365), drawn since the font's `▦ ▥ ▤` read as one when small: 1em square, as Page is.
function Drawn({ children }: { children: ReactNode }) {
  return (
    <svg width="1em" height="1em" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" style={{ verticalAlign: '-0.125em' }} aria-hidden>
      {children}
    </svg>
  )
}

export const PIECE_GLYPH: Record<PieceKind, ReactNode> = {
  // Two cards and a link.
  plane: (
    <Drawn>
      <path d="M1.5 2.5h8v5h-8z M8.5 10.5h8v5h-8z M6 7.5l5 3" />
    </Drawn>
  ),
  // A grid with a cell filled.
  matrix: (
    <Drawn>
      <path d="M2 2h14v14H2z M2 6.7h14 M2 11.3h14 M6.7 2v14 M11.3 2v14" />
      <path d="M6.7 6.7h4.6v4.6H6.7z" fill="currentColor" stroke="none" />
    </Drawn>
  ),
  // A head and rows.
  table: (
    <Drawn>
      <path d="M2 3h14v3H2z" fill="currentColor" stroke="none" />
      <path d="M2 9h14 M2 12h14 M2 15h14" />
    </Drawn>
  ),
  documents: <Page behind />,
  document: <Page />,
  // A kanban (D-251): columns side by side.
  kanban: (
    <Drawn>
      <path d="M2 2.5h3.6v13H2z M7.2 2.5h3.6v8H7.2z M12.4 2.5H16V13h-3.6z" />
    </Drawn>
  ),
  // A timeline (D-262): tasks along the days.
  timeline: (
    <Drawn>
      <path d="M2 2v14" />
      <path d="M4 3h7v3H4z M7 8h8v3H7z M4.5 13h5v2.6h-5z" fill="currentColor" stroke="none" />
    </Drawn>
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
