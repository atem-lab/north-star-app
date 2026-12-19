// The HUD's icons (D-343): every HUD tool's glyph, drawn alike on one 18-unit grid with 1.5 strokes and square ends,
// so the side nav and the corner read as one set. Button's `md` sizes them (`--tool-icon`); none sets its own size. Before,
// each was drawn where it was used: 18, 20 and 16 units, strokes 1.2–1.6, and the gear a text glyph (smaller).
// A new HUD tool draws its icon here.

import type { ReactNode } from 'react'

const S = 1.5

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 18 18" aria-hidden fill="none" stroke="currentColor" strokeWidth={S} strokeLinecap="square">
      {children}
    </svg>
  )
}

// Fit: four corners round a square.
export const FitIcon = () => (
  <Icon>
    <path d="M1.75 6V1.75H6M12 1.75h4.25V6M16.25 12v4.25H12M6 16.25H1.75V12" />
    <rect x="6.25" y="6.25" width="5.5" height="5.5" strokeWidth="1" />
  </Icon>
)

// Find and go to: a compass, its needle to the north.
export const CompassIcon = () => (
  <Icon>
    <circle cx="9" cy="9" r="7.25" />
    <path d="M9 3.5 11 9H7z" fill="currentColor" stroke="none" />
    <path d="M7 9h4l-2 5.5z" strokeWidth="1" strokeLinejoin="round" />
  </Icon>
)

// The guide: a question mark.
export const GuideIcon = () => (
  <Icon>
    <path d="M5.75 6.25a3.25 3.25 0 1 1 4.9 2.8c-.95.55-1.65 1.2-1.65 2.3v.9" />
    <rect x="8.25" y="14.25" width="1.5" height="1.5" fill="currentColor" stroke="none" />
  </Icon>
)

// Decks and their days: a deck's columns over a bar of days.
export const DeckIcon = () => (
  <Icon>
    <path d="M1.75 1.75h3.5v8.5h-3.5zM7.25 1.75h3.5v6h-3.5zM12.75 1.75h3.5v10h-3.5z" />
    <path d="M1.75 15.25h14.5M5 13.5v3.5M13 13.5v3.5" />
  </Icon>
)

// A deck's days, under its board: bars along a strip of days.
export const DaysIcon = () => (
  <Icon>
    <path d="M1.75 3.25h14.5M4.5 1.75v3M9 1.75v3M13.5 1.75v3M2.75 8.25h7M6.75 11.75h8M4.75 15.25h5" />
  </Icon>
)

// A folder (D-415): its tab on the left, its body under it.
export const FolderIcon = () => (
  <Icon>
    <path d="M1.75 3.75h5l1.5 1.75h8v9.75H1.75z" />
  </Icon>
)

// Docs (D-412): a sheet with its corner folded, two lines of text on it.
export const DocsIcon = () => (
  <Icon>
    <path d="M3.75 1.75h7l3.5 3.5v11h-10.5z" />
    <path d="M10.75 1.75v3.5h3.5M6.5 9h5M6.5 12h5" />
  </Icon>
)

// Back to your workspaces: an arrow pointing left, where North Star's mark stands in the spine (shown on hover).
export const BackIcon = () => (
  <Icon>
    <path d="M14.5 9H4M8 5 4 9l4 4" />
  </Icon>
)

// Threads: the comment mark (Threads.tsx's SpeechIcon, on this grid).
export const ThreadsIcon = () => (
  <Icon>
    <path d="M1.75 2.75h14.5v10h-8.5l-4 3.5v-3.5h-2z" strokeLinecap="butt" />
    <rect x="4.5" y="7" width="2" height="2" fill="currentColor" stroke="none" />
    <rect x="8" y="7" width="2" height="2" fill="currentColor" stroke="none" />
    <rect x="11.5" y="7" width="2" height="2" fill="currentColor" stroke="none" />
  </Icon>
)

// Settings: a gear, eight teeth round a ring.
const TEETH = [0, 45, 90, 135, 180, 225, 270, 315]
export const GearIcon = () => (
  <Icon>
    <circle cx="9" cy="9" r="4.75" />
    <circle cx="9" cy="9" r="1.75" />
    {TEETH.map((a) => (
      <path key={a} d="M9 1.5v2.75" strokeWidth="2.25" strokeLinecap="butt" transform={`rotate(${a} 9 9)`} />
    ))}
  </Icon>
)

// ── A Button's glyphs (D-384) ──
// What an `icon` Button holds when it holds a symbol: drawn, never typed. Typed, each came from whatever font had it
// (`×` and `‹` JetBrains Mono's, `✎` `⌫` `⋯` a system font's), so every one was its own size and weight and sat at its
// own height. Here they share one 12-unit box, the same ink (about 7 units across, in the middle), 1.25 strokes with
// round ends, as the round controls have. Button sizes them at 1.25em (15 px at its text, growing with a console's),
// so their ink is as tall as a capital letter beside them and their stroke as heavy as the text's.
// Letters stay letters (`B`, `H1`, `100%`). A new symbol on a button is drawn here.
const G = 1.25
function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth={G} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}
const path = (d: string) => () => (
  <Glyph>
    <path d={d} />
  </Glyph>
)

// Close, take away.
export const CloseIcon = path('M2.75 2.75l6.5 6.5M9.25 2.75l-6.5 6.5')
// Before and after: a page, a week, a column's place.
export const PrevIcon = path('M7.5 2.5 4 6l3.5 3.5')
export const NextIcon = path('M4.5 2.5 8 6 4.5 9.5')
// A zoom's steps, an add.
export const MinusIcon = path('M2.5 6h7')
export const PlusIcon = path('M2.5 6h7M6 2.5v7')
// Finished, done.
export const CheckIcon = path('M2.5 6.5 5 9l4.5-6')
// At most: a column's limit.
export const LimitIcon = path('M8.5 2.25 3.5 4.75l5 2.5M3.5 9.75h5')
// Rename: a pencil.
export const EditIcon = path('M2.5 9.5l.55-2.35 5.1-5.1 1.8 1.8-5.1 5.1zM6.9 3.3l1.8 1.8')
// Write in it: a pilcrow.
export const WriteIcon = path('M9.5 2.5H5.5a2.25 2.25 0 0 0 0 4.5h1.25M6.75 2.5v7.25M8.75 2.5v7.25')
// Put it somewhere, go there.
export const PlaceIcon = path('M3 9l5.75-5.75M4.5 3.25h4.25V7.5')
// Download.
export const DownloadIcon = path('M6 2.25v5M3.5 5.25 6 7.75l2.5-2.5M2.75 9.75h6.5')
// Delete: a bin.
export const BinIcon = path('M2.5 3.75h7M4.75 3.75V2.5h2.5v1.25M3.5 3.75l.45 5.75h4.1l.45-5.75')
// A quarter turn either way.
export const TurnLeftIcon = path('M3 6.5a3.25 3.25 0 1 0 1-2.75L2.75 5M2.75 2.5V5h2.5')
export const TurnRightIcon = path('M9 6.5a3.25 3.25 0 1 1-1-2.75L9.25 5M9.25 2.5V5h-2.5')
// As the page, and beside the canvas again: two arrows out, two in (a place's head, the agent's).
export const GrowIcon = path('M7.25 2.25h2.5v2.5M9.5 2.5 7 5M4.75 9.75h-2.5v-2.5M2.5 9.5 5 7')
export const ShrinkIcon = path('M9.75 5h-2.5V2.5M7.5 4.75 10 2.25M2.25 7h2.5v2.5M4.5 7.25 2 9.75')
// Find in it.
export const FindIcon = path('M7.5 7.5 9.75 9.75M8 5.25a2.75 2.75 0 1 1-5.5 0 2.75 2.75 0 0 1 5.5 0z')
// Send it.
export const SendIcon = path('M6 9.75v-7M3 5.5l3-3 3 3')
// Show it where it is on the canvas.
export const TargetIcon = path('M6 1.75v1.5M6 8.75v1.5M1.75 6h1.5M8.75 6h1.5M8.25 6a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0z')
// A list of them.
export const ListIcon = path('M2.5 3.5h7M2.5 6h7M2.5 8.5h7')
// More: three dots.
export const MoreIcon = () => (
  <Glyph>
    <path d="M2.5 6h.01M6 6h.01M9.5 6h.01" strokeWidth="1.75" />
  </Glyph>
)
// Shared or only yours: a disc, half filled.
export const ShareIcon = () => (
  <Glyph>
    <circle cx="6" cy="6" r="3.5" />
    <path d="M6 2.5a3.5 3.5 0 0 0 0 7z" fill="currentColor" stroke="none" />
  </Glyph>
)

// A menu's actions (D-482): what a right-click or a `⋯` offers, side by side and in its rows.
// Open it, go into it: an arrow in.
export const OpenIcon = path('M2.5 6h6.25M6.25 3.25 9 6l-2.75 2.75')
// In a new tab: a box with an arrow out of its corner.
export const NewTabIcon = path('M5.25 2.75H2.75v6.5h6.5V6.75M6.75 2.5h2.75v2.75M9.25 2.75 5.75 6.25')
// Copy: two sheets.
export const CopyIcon = path('M4.25 4.25h5.25v5.25H4.25zM2.5 7.75V2.5h5.25')
// Duplicate: a sheet and a plus beside it.
export const DuplicateIcon = path('M2.5 2.5h5v5h-5zM9.5 6.5v3M8 8h3')
// Comment: a speech box.
export const SpeechIcon = path('M2.25 2.75h7.5v5h-4.5l-2.25 2v-2h-.75z')
// Move it somewhere else: an arrow across into a box.
export const MoveIcon = path('M6.75 2.75h2.5v6.5h-2.5M2.25 6h5M5.5 4.25 7.25 6 5.5 7.75')
// Link it to another: two links.
export const LinkIcon = path('M5.25 6.75 6.75 5.25M4.75 4.5 3.75 5.5a1.75 1.75 0 0 0 2.5 2.5l1-1M7.25 7.5l1-1a1.75 1.75 0 0 0-2.5-2.5l-1 1')
// Fold or unfold what it holds: a chevron down.
export const FoldIcon = path('M3 4.75 6 7.75l3-3')
// The fold's chevron turned up: a row moved up (a card type's field, D-499 step 3.3).
export const UpIcon = path('M3 7.25 6 4.25l3 3')
// Leave: an arrow out of a door.
export const LeaveIcon = path('M5.25 2.5h-2.5v7h2.5M7.5 4 9.5 6l-2 2M9.25 6H4.75')
// Invite someone: a person and a plus.
export const InviteIcon = path('M4.5 5.5a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5zM1.75 9.75c0-1.75 1.25-2.75 2.75-2.75s2.75 1 2.75 2.75M9.25 3.5v3M7.75 5h3')
// A code to join with: brackets.
export const CodeIcon = path('M4.25 3.25 1.75 6l2.5 2.75M7.75 3.25 10.25 6l-2.5 2.75')

// ── A piece's tools (D-503) ──
// What a piece's spine holds (PieceSpine.tsx, D-500), drawn as its kind's glyph is (glyphs.tsx' `Kind`, set A "Çizgi"):
// one 20 grid, a 1.6 stroke, square ends and corners, a filled part only where it says what it is (focus' middle, a
// link's bridge). The spine draws them at 18 px; in `⋯`'s list they take the row's size.
function Tool({ children, stroke = 1.6 }: { children: ReactNode; stroke?: number }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="square" strokeLinejoin="miter">
      {children}
    </svg>
  )
}
const tool = (d: string, filled?: string) => () => (
  <Tool>
    <path d={d} />
    {filled && <path d={filled} fill="currentColor" stroke="none" />}
  </Tool>
)

// Focus: corners round a filled middle.
export const PieceFocusIcon = tool('M2.5 7V2.5H7 M13 2.5h4.5V7 M17.5 13v4.5H13 M7 17.5H2.5V13', 'M7.5 7.5h5v5h-5z')
// Edit: a pencil.
export const PieceEditIcon = tool('M3 17l1.2-4.4 9.2-9.2 3.2 3.2-9.2 9.2z M11.6 5.2l3.2 3.2')
// Link to a plane: two blocks and the bridge between them; unlink: the two apart, the bridge broken.
export const PieceLinkIcon = tool('M2.5 5h6v10h-6z M11.5 5h6v10h-6z', 'M8.5 8.75h3v2.5h-3z')
export const PieceUnlinkIcon = tool('M2.5 5h5v10h-5z M12.5 5h5v10h-5z M9 8.5h.5 M10.5 11.5h.5')
// Unframe: the frame dashed away from its rows; frame: drawn round them again.
export const PieceUnframeIcon = tool('M2.5 2.5h3 M8.5 2.5h3 M14.5 2.5h3v3 M17.5 8.5v3 M17.5 14.5v3h-3 M11.5 17.5h-3 M5.5 17.5h-3v-3 M2.5 11.5v-3 M2.5 5.5v-3 M6 7.5h8 M6 10.5h8 M6 13.5h4.5')
export const PieceFrameIcon = tool('M2.5 2.5h15v15h-15z M6 7.5h8 M6 10.5h8 M6 13.5h4.5')
// Conversations inside: a speech box.
export const PieceCommentIcon = tool('M2.5 3.5h15v10H9.5L5.5 17v-3.5h-3z')
// Open it where it lives (a link's site, D-515): a box and an arrow out of its corner.
export const PieceOpenIcon = tool('M8.5 3.5h-5v13h13v-5 M11.5 2.5h6v6 M17.5 2.5l-8 8')
// Use it here (a site, D-518): a window with the pointer in it.
export const PieceUseIcon = tool('M17.5 8V3.5h-15v11H8 M2.5 6.5h15', 'M10 9.5l7.5 3-3.2 1.2-1.3 3.3z')
// Play it (a video, a recording, D-519): the old sign, outlined.
export const PiecePlayIcon = tool('M5.5 3.5v13l11-6.5z')
export const PiecePauseIcon = tool('M5 3.5h3.5v13H5z M11.5 3.5H15v13h-3.5z')
// Record it (D-519): a microphone on its stand.
export const MicIcon = tool('M7.5 2.5h5v8.5h-5z M4.5 9v5h11V9 M10 14v3 M6.5 17.5h7')
// How fast it plays: a dial and its hand.
export const PieceSpeedIcon = tool('M3.2 14.5a7.5 7.5 0 1 1 13.6 0 M10 11.5l3.5-4.5')
// Its file saved (D-519): an arrow down onto a line.
export const PieceDownloadIcon = tool('M10 2.5v10 M5.5 8.5L10 13l4.5-4.5 M3.5 16.5h13')
// Read it again (a link, D-515): a turn with its arrow's head.
export const PieceAgainIcon = tool('M16.5 10.5a6.5 6.5 0 1 1-2.2-5.4 M15.5 2.5v3.5H12')
// Take a picture of its site (D-524): a page with the corners of a frame round it.
export const PieceShotIcon = tool('M2.5 6V2.5H6 M14 2.5h3.5V6 M17.5 14v3.5H14 M6 17.5H2.5V14 M6.5 6.5h7v7h-7z')
// Show a part of it (D-521): a picture's two crossing corners; a recording's two ends with its sound between.
export const PieceCropIcon = tool('M5.5 2.5v12h12 M2.5 5.5h12v12')
export const PieceClipIcon = tool('M4 3.5v13 M16 3.5v13 M7.5 8v4 M10 6v8 M12.5 8v4')
// Its address copied: one sheet over another.
export const PieceCopyIcon = tool('M7 7h9.5v9.5H7z M4 13V3.5h9.5')
// More: three squares.
export const PieceMoreIcon = tool('', 'M3 8.75h2.5v2.5H3z M8.75 8.75h2.5v2.5h-2.5z M14.5 8.75H17v2.5h-2.5z')
// Done: a tick, heavier.
export const PieceDoneIcon = () => (
  <Tool stroke={2}>
    <path d="M3.5 10.5l4 4 9-9" />
  </Tool>
)
// Move to another canvas: an arrow into a box.
export const PieceMoveIcon = tool('M10.5 3h7v14h-7 M2.5 10h10 M9 6.5l3.5 3.5L9 13.5')
// Also on another canvas: two sheets and a plus.
export const PieceAlsoIcon = tool('M6.5 2.5h11v11 M2.5 6.5h11v11h-11z M8 9.5v5 M5.5 12h5')
// Delete: a bin.
export const PieceDeleteIcon = tool('M3 5.5h14 M7.5 5.5V3h5v2.5 M4.75 5.5l.9 12h8.7l.9-12 M8.5 9v5 M11.5 9v5')
// Setup: three sliders, each line broken round its knob.
export const PieceSetupIcon = tool('M2.5 5.5h3 M8.5 5.5h9 M5.5 4h3v3h-3z M2.5 10h9 M14.5 10h3 M11.5 8.5h3v3h-3z M2.5 14.5h5 M10.5 14.5h7 M7.5 13h3v3h-3z')
// Its kind's own tools: four squares.
export const PieceToolsIcon = tool('M3 3h5.5v5.5H3z M11.5 3H17v5.5h-5.5z M3 11.5h5.5V17H3z M11.5 11.5H17V17h-5.5z')
// On several canvases: two sheets.
export const PieceWhereIcon = tool('M5.5 2.5h12v12 M2.5 5.5h12v12h-12z')
