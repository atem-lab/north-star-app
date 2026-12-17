import { example } from '../../gallery/example'
import { Button } from './Button'
import { BinIcon, CheckIcon, CloseIcon, CodeIcon, SpeechIcon, CopyIcon, DuplicateIcon, FoldIcon, InviteIcon, LeaveIcon, LinkIcon, MoveIcon, NewTabIcon, OpenIcon, CompassIcon, DeckIcon, DocsIcon, DownloadIcon, FolderIcon, EditIcon, FitIcon, GearIcon, GuideIcon, LimitIcon, MinusIcon, MoreIcon, NextIcon, PlaceIcon, PlusIcon, PrevIcon, ShareIcon, ThreadsIcon, TurnLeftIcon, TurnRightIcon, UpIcon, WriteIcon, PieceFocusIcon, PieceEditIcon, PieceLinkIcon, PieceUnlinkIcon, PieceUnframeIcon, PieceFrameIcon, PieceCommentIcon, PieceSetupIcon, PieceToolsIcon, PieceMoveIcon, PieceAlsoIcon, PieceWhereIcon, PieceDeleteIcon, PieceDoneIcon, PieceMoreIcon } from './hudIcons'
import { none } from '../../gallery/samples'

const GLYPHS = [
  ['close', CloseIcon], ['before', PrevIcon], ['after', NextIcon], ['less', MinusIcon], ['more of it', PlusIcon], ['done', CheckIcon],
  ['at most', LimitIcon], ['rename', EditIcon], ['write', WriteIcon], ['place', PlaceIcon], ['download', DownloadIcon], ['delete', BinIcon],
  ['turn left', TurnLeftIcon], ['turn right', TurnRightIcon], ['more', MoreIcon], ['shared', ShareIcon],
  ['open', OpenIcon], ['new tab', NewTabIcon], ['copy', CopyIcon], ['duplicate', DuplicateIcon], ['comment', SpeechIcon], ['move', MoveIcon],
  ['link', LinkIcon], ['fold', FoldIcon], ['up', UpIcon], ['leave', LeaveIcon], ['invite', InviteIcon], ['code', CodeIcon],
] as const
const PIECE = [
  ['focus', PieceFocusIcon], ['edit', PieceEditIcon], ['link', PieceLinkIcon], ['unlink', PieceUnlinkIcon], ['unframe', PieceUnframeIcon],
  ['frame', PieceFrameIcon], ['comments', PieceCommentIcon], ['setup', PieceSetupIcon], ['its tools', PieceToolsIcon], ['move to…', PieceMoveIcon],
  ['also on…', PieceAlsoIcon], ['where', PieceWhereIcon], ['delete', PieceDeleteIcon], ['done', PieceDoneIcon], ['more', PieceMoreIcon],
] as const
const SET = [
  ['fit', FitIcon],
  ['find', CompassIcon],
  ['guide', GuideIcon],
  ['decks', DeckIcon],
  ['threads', ThreadsIcon],
  ['docs', DocsIcon],
  ['folder', FolderIcon],
  ['settings', GearIcon],
] as const

export default example({
  name: 'hudIcons',
  place: 'hud/navigation',
  also: ['hud/corner'],
  file: 'src/ui/primitives/hudIcons.tsx',
  note: 'the HUD’s icons (D-343): one 18-unit grid, 1.5 strokes, sized by Button’s md; top to bottom as on the screen',
  states: {
    'a Button’s glyphs (D-384)': {
      render: () => (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center', maxWidth: 'var(--size-md)' }}>
          {GLYPHS.map(([k, I]) => (
            <Button key={k} icon title={k} onClick={none}>
              <I />
            </Button>
          ))}
          <Button icon onClick={none}>100%</Button>
          <Button icon pressed onClick={none}><CheckIcon /></Button>
          <Button icon tone="danger" title="take it out" onClick={none}><CloseIcon /></Button>
        </div>
      ),
      note: 'drawn, never typed: one 12-unit box, the same ink and stroke, 1em in the button',
    },
    'a piece’s tools (D-503)': {
      render: () => (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center', maxWidth: 'var(--size-md)' }}>
          {PIECE.map(([k, I]) => (
            <Button key={k} icon size="md" label={k} onClick={none}>
              <I />
            </Button>
          ))}
        </div>
      ),
      note: 'what a piece’s spine holds, drawn as its kind’s glyph is: one 20 grid, a 1.6 stroke, square ends',
    },
    set: () => (
      <div style={{ display: 'flex', gap: 'var(--space-6)', alignItems: 'center' }}>
        {SET.map(([k, I]) => (
          <Button icon size="md" key={k} label={k} onClick={none}>
            <I />
          </Button>
        ))}
      </div>
    ),
    'one open': () => (
      <div style={{ display: 'flex', gap: 'var(--space-6)', alignItems: 'center' }}>
        {SET.map(([k, I]) => (
          <Button icon size="md" key={k} label={k} pressed={k === 'decks'} badge={k === 'threads' ? 2 : 0} dot={k === 'guide'} onClick={none}>
            <I />
          </Button>
        ))}
      </div>
    ),
  },
})
