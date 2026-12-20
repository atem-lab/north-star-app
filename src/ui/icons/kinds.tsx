// The icon catalog's kinds (D-528, icons.tsx): a piece's kind and text's kinds, the same wherever they're listed (the
// side nav's `+`, the right-click, go to, the finder, a piece's spine), drawn as every icon is ("Çizgi", D-503). A record
// each, so a list can ask for a kind by name; the kinds that are a page too (a deck is Tasks', documents Docs') are
// icons.tsx' own, here by name.
import type { ReactNode } from 'react'
import type { PieceKind } from '../../data/model'
import { DeckIcon, DocumentsIcon, Icon, TimelineIcon } from './icons'

export const KIND_ICON: Record<PieceKind, ReactNode> = {
  // Two cards and the link between them.
  plane: (
    <Icon>
      <path d="M2.5 3h8v5.5h-8zM9.5 11.5h8V17h-8zM6.5 8.5v5.75h3" vectorEffect="non-scaling-stroke" />
    </Icon>
  ),
  // A grid.
  matrix: (
    <Icon>
      <path d="M2.5 2.5h15v15h-15zM7.5 2.5v15M12.5 2.5v15M2.5 7.5h15M2.5 12.5h15" vectorEffect="non-scaling-stroke" />
    </Icon>
  ),
  // A head, rows and a first column.
  table: (
    <Icon>
      <path d="M2.5 3.5h15v13h-15zM2.5 7.5h15M2.5 12h15M8 7.5v9" vectorEffect="non-scaling-stroke" />
    </Icon>
  ),
  // Pages, one behind the other.
  documents: <DocumentsIcon />,
  // A page with its corner folded and two lines.
  media: (
    <Icon>
      <path d="M4 2.5h8l4 4v11H4zM12 2.5v4h4M7 10.5h6M7 14h4" vectorEffect="non-scaling-stroke" />
    </Icon>
  ),
  // A kanban (D-251): columns of cards.
  kanban: <DeckIcon />,
  // A timeline (D-262): tasks along the days from a line.
  timeline: <TimelineIcon />,
}

// Text's kinds (D-188).
export const TEXT_ICON: Record<'heading' | 'paragraph' | 'sticky' | 'section' | 'title', ReactNode> = {
  // A capital T.
  heading: (
    <Icon>
      <path d="M3.5 4h13M10 4v12" vectorEffect="non-scaling-stroke" />
    </Icon>
  ),
  // Lines of text, the last short.
  paragraph: (
    <Icon>
      <path d="M3 4.5h14M3 8.5h14M3 12.5h14M3 16.5h7.5" vectorEffect="non-scaling-stroke" />
    </Icon>
  ),
  // A note with its corner folded.
  sticky: (
    <Icon>
      <path d="M3 3h14v9l-5 5H3zM17 12h-5v5" vectorEffect="non-scaling-stroke" />
    </Icon>
  ),
  // A frame drawn round things: dashed.
  section: (
    <Icon>
      <path d="M2.5 2.5h15v15h-15z" strokeDasharray="2.5 2.5" vectorEffect="non-scaling-stroke" />
    </Icon>
  ),
  // The north star.
  title: (
    <Icon>
      <path d="M10 2.5 11.5 8.5 17.5 10l-6 1.5L10 17.5l-1.5-6L2.5 10l6-1.5z" vectorEffect="non-scaling-stroke" />
    </Icon>
  ),
}

// A card of a type (the `+`'s and the right-click's makers): a block, its bar filled, coloured by the row's tone.
export const CARD_ICON = (
  <Icon>
    <path d="M2.5 5h15v10h-15z" fill="currentColor" fillOpacity="0.35" />
    <path d="M2.5 5h3v10h-3z" fill="currentColor" stroke="none" />
  </Icon>
)
// A package (D-240): cards bound in a frame.
export const PACKAGE_ICON = (
  <Icon>
    <path d="M2.5 4h15v12h-15zM5 7.5h4.5v5H5zM10.5 7.5H15v5h-4.5z" vectorEffect="non-scaling-stroke" />
  </Icon>
)
