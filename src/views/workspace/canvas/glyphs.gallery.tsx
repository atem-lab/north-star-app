import { example } from '../../../gallery/example'
import { CARD_GLYPH, PACKAGE_GLYPH, PIECE_GLYPH, TEXT_GLYPH } from './glyphs'
import { CARD_TONE } from '../../../ui/foundation/cardTone'

const cell = (name: string, glyph: React.ReactNode, tone?: string) => (
  <span key={name} style={{ display: 'grid', justifyItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-lg)', color: tone ?? 'var(--fg)' }}>
    {glyph}
    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--fg-dim)' }}>{name}</span>
  </span>
)
const grid = (children: React.ReactNode) => <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, var(--size-xs))', gap: 'var(--space-4)' }}>{children}</div>

export default example({
  name: 'Glyphs',
  place: 'canvas/pieces',
  file: 'src/views/workspace/canvas/glyphs.tsx',
  note: 'each thing’s small picture, drawn (D-365; D-482: no font’s box glyphs in a menu): the pieces, text’s kinds, a card of a type, a package; the `+`, the right-click, go to and the finder',
  states: {
    pieces: () => grid(Object.entries(PIECE_GLYPH).map(([k, g]) => cell(k, g))),
    text: () => grid(Object.entries(TEXT_GLYPH).map(([k, g]) => cell(k, g))),
    'cards and a package': () => grid([...(['customer', 'problem', 'competitor', 'idea', 'feature'] as const).map((t) => cell(t, CARD_GLYPH, CARD_TONE[t])), cell('package', PACKAGE_GLYPH, CARD_TONE.package)]),
  },
})
