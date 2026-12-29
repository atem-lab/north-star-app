// The icon catalog (D-528): every icon in the app comes from here, named by what it means, drawn once. A thing has
// one icon wherever it shows (a piece's spine, a menu, a page's head, the finder), so "delete" is one bin, "comment"
// one bubble, Tasks the deck's own glyph. A new icon is drawn here, never in place (check:kit's `rawIcon`); before
// drawing one, look for its meaning in the gallery's page (`icons`).
//
// One look, "Çizgi" (D-503): a 20-unit grid, outlines with square ends and corners, the ink from 2.5 to 17.5, a fill
// only where it says what it is (focus' middle, the compass' north, a comment's dots). The line is the same width at
// every size (`--icon-stroke`, non-scaling), so an icon in a small button is as heavy as the text beside it and one on
// the spine as heavy as its neighbours. Its size is its place's: 1em by default, Button's box (`--_icon`), a tile's.
// A piece's kinds and text's kinds, which are records, are in kinds.tsx beside this.

// The frame and `draw` are Icon.tsx' (the landing's icons draw from it before the rest of the catalog is fetched).
import { Icon, draw } from './Icon'
export { Icon }
export { MailIcon } from './firstLoad'

// ── Moving about ──
export const CloseIcon = () => draw('M3.5 3.5l13 13M16.5 3.5l-13 13')
export const PrevIcon = () => draw('M12.5 4.5 7 10l5.5 5.5')
export const NextIcon = () => draw('M7.5 4.5 13 10l-5.5 5.5')
export const FoldIcon = () => draw('M4.5 7.5 10 13l5.5-5.5')
export const UpIcon = () => draw('M4.5 12.5 10 7l5.5 5.5')
// Back to your workspaces: an arrow pointing left.
export const BackIcon = () => draw('M16.5 10h-12M8.5 5.5 4 10l4.5 4.5')
// Open it, go into it: an arrow in.
export const OpenIcon = () => draw('M3 10h13M11 5l5 5-5 5')
// Open it elsewhere (a new tab, a site): a box and an arrow out of it.
export const OpenAwayIcon = () => draw('M8.5 3.5h-5v13h13v-5M11.5 2.5h6v6M17.5 2.5l-8 8')
// Find and go to: a compass, its north filled.
export const CompassIcon = () => draw('M10 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 1 0 0-15zM8 10h4l-2 5z', 'M10 4.5l2.2 5.5H7.8z')
// Find in a list: a lens.
export const FindIcon = () => draw('M8.5 3a5.5 5.5 0 1 0 0 11 5.5 5.5 0 1 0 0-11zM12.5 12.5l5 5')
// Fit everything in view: four corners round a square.
export const FitIcon = () => draw('M2.5 7V2.5H7M13 2.5h4.5V7M17.5 13v4.5H13M7 17.5H2.5V13M7.5 7.5h5v5h-5z')
// Focus on it: corners round a filled middle.
export const FocusIcon = () => draw('M2.5 7V2.5H7M13 2.5h4.5V7M17.5 13v4.5H13M7 17.5H2.5V13', 'M7.5 7.5h5v5h-5z')
// Where it is: one box over another.
export const WhereIcon = () => draw('M5.5 2.5h12v12M2.5 5.5h12v12h-12z')
// Aim at it, show it.
export const TargetIcon = () => draw('M10 2v3M10 15v3M2 10h3M15 10h3M10 5.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9z')

// ── The pages and the corner ──
// The guide: a question mark, its dot filled.
export const GuideIcon = () => draw('M6.5 7V4.5L8 3h4l1.5 1.5V8L10 10.5v2', 'M9 15h2v2H9z')
// Talk: two bubbles, one answering the other.
export const TalkIcon = () => draw('M2.5 3h11v8H8l-3.5 3v-3h-2zM15.5 7h2v7.5H16V17l-3-2.5H8.5')
// A comment on something (D-167): one bubble, three dots in it.
export const CommentIcon = () => draw('M2.5 3.5h15v10H9.5L5.5 17v-3.5h-3z', 'M5.5 7.5h2v2h-2zM9 7.5h2v2H9zM12.5 7.5h2v2h-2z')
// The agent: its orb, two eyes.
export const AgentIcon = () => draw('M10 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 1 0 0-15z', 'M6.75 8h1.75v4H6.75zM11.5 8h1.75v4H11.5z')
// A deck (D-251) and Tasks, which shows the decks: columns of cards.
export const DeckIcon = () => draw('M2.5 2.5h4v3.5h-4zM2.5 8.5h4V12h-4zM8 2.5h4v3.5H8zM8 8.5h4V12H8zM8 14.5h4V18H8zM13.5 2.5h4v3.5h-4z')
// A timeline (D-262) and a deck's days: tasks along the days from a line.
export const TimelineIcon = () => draw('M2.5 2v16M5.5 3.5h7v3h-7zM9 8.5h8.5v3H9zM6 13.5h5v3H6z')
// Documents and Docs, which shows them: pages, one behind the other.
export const DocumentsIcon = () => draw('M6.5 2.5h7l3.5 3.5V15M3 5.5h7.5L14 9v8.5H3zM10.5 5.5V9H14')
// A folder (D-415): its tab on the left.
export const FolderIcon = () => draw('M2.5 4.5h5.5l1.5 2h8v10h-15z')
// Bundles (D-538): sets of card types, three squares and a fourth to add.
export const BundlesIcon = () => draw('M3 3h5.5v5.5H3zM11.5 3H17v5.5h-5.5zM3 11.5h5.5V17H3zM14.25 11.5V17M11.5 14.25H17')
// Settings: a ring with a square in it, eight teeth.
export const GearIcon = () => (
  <Icon>
    <circle cx="10" cy="10" r="5" vectorEffect="non-scaling-stroke" />
    <path d="M8.6 8.6h2.8v2.8H8.6z" vectorEffect="non-scaling-stroke" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
      <path key={a} d="M8.8 1.8h2.4V5H8.8z" fill="currentColor" stroke="none" transform={`rotate(${a} 10 10)`} />
    ))}
  </Icon>
)

// ── Making and changing ──
export const PlusIcon = () => draw('M10 3v14M3 10h14')
export const MinusIcon = () => draw('M3 10h14')
export const CheckIcon = () => draw('M3.5 10.5l4 4 9-9')
export const EditIcon = () => draw('M3 17l1.2-4.4 9.2-9.2 3.2 3.2-9.2 9.2zM11.6 5.2l3.2 3.2')
// Write a document: a paragraph's mark.
export const WriteIcon = () => draw('M16.5 3H9a4.5 4.5 0 0 0 0 9h2.5M11.5 3v14M15 3v14')
export const CopyIcon = () => draw('M7 7h9.5v9.5H7zM4 13V3.5h9.5')
export const DuplicateIcon = () => draw('M2.5 2.5h10v10h-10zM16 11v6M13 14h6')
// Also on another canvas: one box behind another, a plus.
export const AlsoIcon = () => draw('M6.5 2.5h11v11M2.5 6.5h11v11h-11zM8 9.5v5M5.5 12h5')
// Move it (to another canvas, folder): an arrow into a box.
export const MoveIcon = () => draw('M10.5 3h7v14h-7M2.5 10h10M9 6.5l3.5 3.5L9 13.5')
// Place it on the canvas.
export const PlaceIcon = () => draw('M4 16 16 4M7 4h9v9')
export const DeleteIcon = () => draw('M3 5.5h14M7.5 5.5V3h5v2.5M4.75 5.5l.9 12h8.7l.9-12M8.5 9v5M11.5 9v5')
export const DownloadIcon = () => draw('M10 2.5v10M5.5 8.5 10 13l4.5-4.5M3.5 16.5h13')
// From this computer onto the canvas (D-529): download turned up.
export const UploadIcon = () => draw('M10 13.5v-10M5.5 7.5 10 3l4.5 4.5M3.5 16.5h13')
// An Office document kept as it is (D-529): a page with its corner turned, and what it holds: lines of text, a sheet's
// cells, a slide.
export const FileTextIcon = () => draw('M4.5 2.5h7.5l3.5 3.5v11.5h-11zM12 2.5V6h3.5M7 10h6M7 12.5h6M7 15h3.5')
export const FileSheetIcon = () => draw('M4.5 2.5h7.5l3.5 3.5v11.5h-11zM12 2.5V6h3.5M7 9.5h6v6H7zM7 12.5h6M10 9.5v6')
export const FileSlidesIcon = () => draw('M4.5 2.5h7.5l3.5 3.5v11.5h-11zM12 2.5V6h3.5M7 9.5h6v4.5H7zM10 14v1.5')
export const SendIcon = () => draw('M10 17.5v-14M4 9.5l6-6 6 6')
export const TurnLeftIcon = () => draw('M4 11a6.5 6.5 0 1 0 2-5.5L3.5 8M3.5 3v5h5')
export const TurnRightIcon = () => draw('M16 11a6.5 6.5 0 1 1-2-5.5L16.5 8M16.5 3v5h-5')
export const GrowIcon = () => draw('M12 2.5h5.5V8M17 3l-5 5M8 17.5H2.5V12M3 17l5-5')
export const ShrinkIcon = () => draw('M17.5 8H12V2.5M12.5 7.5l5-5M2.5 12H8v5.5M7.5 12.5l-5 5')
// At most so many: a less-than over a line.
export const LimitIcon = () => draw('M15 2.5 5 7.5l10 5M5 17h10')
export const ListIcon = () => draw('M3 5h14M3 10h14M3 15h14')
export const MoreIcon = () => draw('', 'M3 8.75h2.5v2.5H3zM8.75 8.75h2.5v2.5h-2.5zM14.5 8.75H17v2.5h-2.5z')
// Shared or only yours: a disc, half filled.
export const ShareIcon = () => draw('M10 4a6 6 0 1 0 0 12 6 6 0 1 0 0-12z', 'M10 4a6 6 0 0 0 0 12z')
export const LeaveIcon = () => draw('M8.5 2.5h-5v15h5M13 6l4 4-4 4M16.5 10h-9')
export const InviteIcon = () => draw('M7 3a3 3 0 1 0 0 6 3 3 0 1 0 0-6zM2 17.5c0-3.25 2.25-5 5-5s5 1.75 5 5M15.5 5v6M12.5 8h6')
export const CodeIcon = () => draw('M6.5 4.5 2 10l4.5 5.5M13.5 4.5 18 10l-4.5 5.5')
// A link between cards: two rings of a chain.
export const LinkIcon = () => draw('M8.25 11.75l3.5-3.5M7.5 7 5 9.5a3.5 3.5 0 0 0 5 5L12.5 12M12.5 13l2.5-2.5a3.5 3.5 0 0 0-5-5L7.5 8')

// ── A piece's own tools (its spine, D-500) ──
// Stick it to a plane: two boxes and the bridge between them; unstuck, apart.
export const LinkPiecesIcon = () => draw('M2.5 5h6v10h-6zM11.5 5h6v10h-6z', 'M8.5 8.75h3v2.5h-3z')
export const UnlinkPiecesIcon = () => draw('M2.5 5h5v10h-5zM12.5 5h5v10h-5zM9 8.5h.5M10.5 11.5h.5')
// Lay it on the canvas, unframed: its frame dashed; framed again: whole.
export const UnframeIcon = () => draw('M2.5 2.5h3M8.5 2.5h3M14.5 2.5h3v3M17.5 8.5v3M17.5 14.5v3h-3M11.5 17.5h-3M5.5 17.5h-3v-3M2.5 11.5v-3M2.5 5.5v-3M6 7.5h8M6 10.5h8M6 13.5h4.5')
export const FrameIcon = () => draw('M2.5 2.5h15v15h-15zM6 7.5h8M6 10.5h8M6 13.5h4.5')
// Use a site in place: a window with a pointer on it.
export const UseIcon = () => draw('M17.5 8V3.5h-15v11H8M2.5 6.5h15', 'M10 9.5l7.5 3-3.2 1.2-1.3 3.3z')
// A site kept live (D-532): its window with a lamp that stays on.
export const KeepLiveIcon = () => draw('M17.5 9V3.5h-15v11H9M2.5 6.5h15', 'M14 11.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z')
export const PlayIcon = () => draw('M5.5 3.5v13l11-6.5z')
export const PauseIcon = () => draw('M5 3.5h3.5v13H5zM11.5 3.5H15v13h-3.5z')
export const MicIcon = () => draw('M7.5 2.5h5v8.5h-5zM4.5 9v5h11V9M10 14v3M6.5 17.5h7')
export const SpeedIcon = () => draw('M3.2 14.5a7.5 7.5 0 1 1 13.6 0M10 11.5l3.5-4.5')
// Read it again, take it again.
export const AgainIcon = () => draw('M16.5 10.5a6.5 6.5 0 1 1-2.2-5.4M15.5 2.5v3.5H12')
// Take a site's picture.
export const ShotIcon = () => draw('M2.5 6V2.5H6M14 2.5h3.5V6M17.5 14v3.5H14M6 17.5H2.5V14M6.5 6.5h7v7h-7z')
export const CropIcon = () => draw('M5.5 2.5v12h12M2.5 5.5h12v12')
export const ClipIcon = () => draw('M4 3.5v13M16 3.5v13M7.5 8v4M10 6v8M12.5 8v4')
// A setup: sliders.
export const SetupIcon = () => draw('M2.5 5.5h3M8.5 5.5h9M5.5 4h3v3h-3zM2.5 10h9M14.5 10h3M11.5 8.5h3v3h-3zM2.5 14.5h5M10.5 14.5h7M7.5 13h3v3h-3z')
// The island's (D-534): what a plane or a deck shows, a funnel; how it's shown, an eye; the suggested order, bars
// shortest first; two side by side; today, a day on a calendar.
export const FilterIcon = () => draw('M2.5 3.5h15l-6 7.5v5.5l-3-1.5v-4z')
export const ViewIcon = () => draw('M1.5 10s3-5.5 8.5-5.5 8.5 5.5 8.5 5.5-3 5.5-8.5 5.5S1.5 10 1.5 10z', 'M10 7.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z')
export const OrderIcon = () => draw('M3 4.5h5M3 10h9M3 15.5h14')
export const SideBySideIcon = () => draw('M2.5 3.5h15v13h-15zM10 3.5v13')
export const TodayIcon = () => draw('M3 4.5h14v12.5H3zM3 8h14M6.5 2.5v3.5M13.5 2.5v3.5', 'M8.5 11h3v3h-3z')
// Its tools: four squares.
export const ToolsIcon = () => draw('M3 3h5.5v5.5H3zM11.5 3H17v5.5h-5.5zM3 11.5h5.5V17H3zM11.5 11.5H17V17h-5.5z')
