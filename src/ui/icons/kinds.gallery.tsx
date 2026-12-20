import type { ReactNode } from 'react'
import { example } from '../../gallery/example'
import { CARD_ICON, KIND_ICON, PACKAGE_ICON, TEXT_ICON } from './kinds'
import { CARD_TONE } from '../foundation/cardTone'
import { PIECE_TONE } from '../foundation/pieceTone'

const cell = (name: string, glyph: ReactNode, tone?: string) => (
  <span key={name} style={{ display: 'grid', justifyItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-lg)', color: tone ?? 'var(--fg)' }}>
    {glyph}
    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--fg-dim)' }}>{name}</span>
  </span>
)
const grid = (children: ReactNode) => <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, var(--size-xs))', gap: 'var(--space-4)' }}>{children}</div>

export default example({
  name: 'Kinds',
  place: 'foundations/icons',
  also: ['canvas/pieces'],
  file: 'src/ui/icons/kinds.tsx',
  note: 'the catalog’s kinds (D-528): a piece’s kind, text’s kinds, a card of a type, a package; the `+`, the right-click, go to, the finder and the spine',
  states: {
    pieces: () => grid(Object.entries(KIND_ICON).map(([k, g]) => cell(k, g, PIECE_TONE[k as keyof typeof PIECE_TONE]))),
    text: () => grid(Object.entries(TEXT_ICON).map(([k, g]) => cell(k, g))),
    'cards and a package': () => grid([...(['customer', 'problem', 'competitor', 'idea', 'feature'] as const).map((t) => cell(t, CARD_ICON, CARD_TONE[t])), cell('package', PACKAGE_ICON, CARD_TONE.package)]),
  },
})
