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
  note: 'a column of tools as cells (D-503, a piece’s spine): no gap, each as wide as the column, the one pointed at a block of its ink, its word on a tag beside it; a Button or a Menu’s trigger inside is a cell by itself',
  states: {
    'a spine’s tools, the word beside': {
      size: [320, 200],
      render: () => (
        <div style={{ width: 'var(--piece-spine)', background: 'var(--type-feature)', color: 'var(--on-accent)', ['--fg' as string]: 'var(--on-accent)', ['--cell-ink' as string]: 'var(--type-feature)', ['--cell-say' as string]: 'var(--type-feature)', ['--cell-say-ink' as string]: 'var(--on-accent)' }}>
          <Cells label="tools">
            <Button icon label="focus" onClick={none}><PieceFocusIcon /></Button>
            <Button icon label="edit" onClick={none}><PieceEditIcon /></Button>
            <Menu icon quiet right label={<PieceMoreIcon />} ariaLabel="more" items={[{ key: 'a', label: 'unframe', onSelect: none }]} />
          </Cells>
        </div>
      ),
      hover: '[data-say="edit"]',
      setup: ({ root }) => void root.querySelector('[data-say="edit"]')?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true })),
      note: 'stacked with no gap, each as wide as the column; the one pointed at a block of its ink, its word on a tag beside it',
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
