import { example } from '../../gallery/example'
import { Button } from './Button'
import { Cells } from './Cells'
import { Menu } from '../patterns/Menu'
import { PieceEditIcon, PieceFocusIcon, PieceMoreIcon } from './hudIcons'
import { none } from '../../gallery/samples'

export default example({
  name: 'Cells',
  place: 'actions/buttons',
  file: 'src/ui/primitives/Cells.tsx',
  note: 'a column of tools as cells (D-503, a piece’s spine): no gap, each as wide as the column, each a menu’s square (a soft wash, its glyph dim), the one pointed at its glyph in the strongest ink, its word on a tag on a menu’s frame beside it (D-513); a Button or a Menu’s trigger inside is a cell by itself',
  states: {
    'a spine’s tools, the word beside': {
      size: [320, 200],
      render: () => (
        <div style={{ width: 'var(--piece-spine)', background: 'var(--piece-card)', boxShadow: 'inset var(--piece-spine-strip) 0 0 var(--kind-plane)' }}>
          <Cells label="tools">
            <Button icon label="focus" onClick={none}><PieceFocusIcon /></Button>
            <Button icon label="edit" onClick={none}><PieceEditIcon /></Button>
            <Menu icon quiet right label={<PieceMoreIcon />} ariaLabel="more" items={[{ key: 'a', label: 'unframe', onSelect: none }]} />
          </Cells>
        </div>
      ),
      hover: '[data-say="edit"]',
      setup: ({ root }) => void root.querySelector('[data-say="edit"]')?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true })),
      note: 'stacked with no gap, each as wide as the column; each a menu’s square (a soft wash, its glyph dim), the one pointed at its glyph in the strongest ink, its word on a tag on a menu’s frame beside it (D-513)',
    },
    'no word (edit, E3)': () => (
      <div style={{ width: 'var(--piece-spine)', background: 'var(--on-accent)', color: 'var(--type-feature)' }}>
        <Cells label="tools" say={false}>
          <Button icon label="focus" onClick={none}><PieceFocusIcon /></Button>
          <Button icon label="edit" onClick={none}><PieceEditIcon /></Button>
        </Cells>
      </div>
    ),
  },
})
